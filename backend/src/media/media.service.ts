import { Injectable } from '@nestjs/common';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { CropTimeline } from './crop-timeline.interface.js';

import { writeFile, unlink, readFile, mkdir } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

const execFileAsync = promisify(execFile);

interface FFprobeOutput {
  streams?: {
    codec_name?: string;
    width?: number;
    height?: number;
    r_frame_rate?: string;
    avg_frame_rate?: string;
    duration?: string;
  }[];
  format?: {
    duration?: string;
  };
}

export interface VideoMetadata {
  durationSeconds: number;
  width: number;
  height: number;
  codec: string;
  frameRate: number | null;
}

@Injectable()
export class MediaService {
  private readonly vaapiChecks = new Map<string, Promise<boolean>>();

  private async isVaapiAvailable(device: string): Promise<boolean> {
    let check = this.vaapiChecks.get(device);

    if (!check) {
      check = execFileAsync(
        'ffmpeg',
        [
          '-hide_banner',
          '-v',
          'error',
          '-init_hw_device',
          `vaapi=va:${device}`,
          '-filter_hw_device',
          'va',
          '-f',
          'lavfi',
          '-i',
          'color=c=black:s=64x64:d=0.1',
          '-frames:v',
          '1',
          '-vf',
          'format=nv12,hwupload',
          '-c:v',
          'h264_vaapi',
          '-rc_mode',
          'CQP',
          '-qp',
          '26',
          '-f',
          'null',
          '-',
        ],
        {
          timeout: 15000,
          maxBuffer: 10 * 1024 * 1024,
        },
      )
        .then(() => true)
        .catch(() => false);

      this.vaapiChecks.set(device, check);
    }

    return check;
  }

  private async getVideoEncoder(): Promise<{
    type: 'vaapi' | 'cpu';
    device?: string;
    allowFallback: boolean;
  }> {
    const mode = (process.env.FFMPEG_HW_ACCELERATION ?? 'auto')
      .trim()
      .toLowerCase();

    if (!['auto', 'vaapi', 'cpu'].includes(mode)) {
      throw new Error(
        `Invalid FFMPEG_HW_ACCELERATION value: ${mode}. Use auto, vaapi, or cpu.`,
      );
    }

    if (mode === 'cpu') {
      return { type: 'cpu', allowFallback: false };
    }

    const device = process.env.FFMPEG_VAAPI_DEVICE ?? '/dev/dri/renderD128';

    const available = await this.isVaapiAvailable(device);

    if (available) {
      return {
        type: 'vaapi',
        device,
        allowFallback: mode === 'auto',
      };
    }

    if (mode === 'vaapi') {
      throw new Error(
        `VAAPI was explicitly requested but is unavailable on ${device}.`,
      );
    }

    return { type: 'cpu', allowFallback: false };
  }

  async getVideoMetadata(filePath: string): Promise<VideoMetadata> {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=codec_name,width,height,r_frame_rate,avg_frame_rate,duration:format=duration',
      '-of',
      'json',
      filePath,
    ]);

    const output = JSON.parse(stdout) as FFprobeOutput;
    const videoStream = output.streams?.[0];

    if (!videoStream) {
      throw new Error('No video stream found in the supplied file.');
    }

    const duration = Number(output.format?.duration ?? videoStream.duration);

    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error('Could not determine video duration.');
    }

    const frameRateString =
      videoStream.avg_frame_rate ?? videoStream.r_frame_rate;

    let frameRate: number | null = null;

    if (frameRateString) {
      const [numerator, denominator] = frameRateString.split('/').map(Number);

      if (
        Number.isFinite(numerator) &&
        Number.isFinite(denominator) &&
        denominator > 0
      ) {
        frameRate = numerator / denominator;
      }
    }

    return {
      durationSeconds: duration,
      width: videoStream.width ?? 0,
      height: videoStream.height ?? 0,
      codec: videoStream.codec_name ?? 'unknown',
      frameRate,
    };
  }

  async validateVideoIntegrity(filePath: string): Promise<void> {
    await execFileAsync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-xerror',
        '-i',
        filePath,
        '-map',
        '0:v:0',
        '-map',
        '0:a?',
        '-f',
        'null',
        '-',
      ],
      {
        timeout: 10 * 60 * 1000,
        maxBuffer: 10 * 1024 * 1024,
      },
    );
  }

  async generateCropTimeline(
    inputPath: string,
    workDir: string,
  ): Promise<CropTimeline> {
    const pythonPath = join(process.cwd(), 'vision', '.venv', 'bin', 'python');

    const analyzeScriptPath = join(
      process.cwd(),
      'vision',
      'scripts',
      'analyze_mouth.py',
    );

    const cropScriptPath = join(
      process.cwd(),
      'vision',
      'scripts',
      'generate_crop_timeline.py',
    );

    const mouthTimelinePath = join(workDir, 'mouth-timeline.json');
    const cropTimelinePath = join(workDir, 'crop-timeline.json');

    // 1. Analyze faces and mouth movement.
    await execFileAsync(pythonPath, [
      analyzeScriptPath,
      '--input',
      inputPath,
      '--output',
      mouthTimelinePath,
    ]);

    // 2. Generate dynamic crop positions.
    await execFileAsync(pythonPath, [
      cropScriptPath,
      '--input',
      mouthTimelinePath,
      '--output',
      cropTimelinePath,
    ]);

    // 3. Load the generated crop timeline.
    const timelineJson = await readFile(cropTimelinePath, 'utf8');

    return JSON.parse(timelineJson) as CropTimeline;
  }

  private generateCropCommands(
    cropTimeline: CropTimeline,
    startSeconds: number,
    endSeconds: number,
  ): string {
    const timeline = cropTimeline.timeline;

    if (timeline.length === 0) {
      throw new Error('Crop timeline is empty.');
    }

    const HANDOFF_TRANSITION_SECONDS = 0.2;
    const HANDOFF_JUMP_THRESHOLD = 30;
    const FRAME_INTERVAL = 1 / 30;
    const TRANSITION_FRAMES = Math.round(HANDOFF_TRANSITION_SECONDS * 30);

    const interpolateX = (timestamp: number): number => {
      if (timestamp <= timeline[0].timestamp) {
        return timeline[0].x;
      }

      const last = timeline[timeline.length - 1];

      if (timestamp >= last.timestamp) {
        return last.x;
      }

      let low = 0;
      let high = timeline.length - 1;

      while (low < high - 1) {
        const middle = Math.floor((low + high) / 2);

        if (timeline[middle].timestamp <= timestamp) {
          low = middle;
        } else {
          high = middle;
        }
      }

      const before = timeline[low];
      const after = timeline[high];

      const progress =
        (timestamp - before.timestamp) / (after.timestamp - before.timestamp);

      return before.x + (after.x - before.x) * progress;
    };

    const commands = [
      `0.000 crop@dyn x ${Math.round(interpolateX(startSeconds))}`,
    ];

    let i = 1;

    while (i < timeline.length && timeline[i].timestamp <= startSeconds) {
      i++;
    }

    while (i < timeline.length) {
      const previous = timeline[i - 1];
      const current = timeline[i];

      if (current.timestamp > endSeconds) {
        break;
      }

      const jump = Math.abs(current.x - previous.x);

      if (jump > HANDOFF_JUMP_THRESHOLD) {
        const transitionStart = current.timestamp;

        for (let frame = 1; frame <= TRANSITION_FRAMES; frame++) {
          const timestamp = transitionStart + frame * FRAME_INTERVAL;

          if (timestamp > endSeconds) {
            break;
          }

          const progress = frame / TRANSITION_FRAMES;

          const x = previous.x + (current.x - previous.x) * progress;

          commands.push(
            `${(timestamp - startSeconds).toFixed(3)} crop@dyn x ${Math.round(x)}`,
          );
        }

        const transitionEnd = transitionStart + HANDOFF_TRANSITION_SECONDS;

        while (i < timeline.length && timeline[i].timestamp <= transitionEnd) {
          i++;
        }

        continue;
      }

      commands.push(
        `${(current.timestamp - startSeconds).toFixed(3)} crop@dyn x ${Math.round(current.x)}`,
      );

      i++;
    }

    return `${commands.join(';\n')};\n`;
  }

  async extractClip(
    inputPath: string,
    outputPath: string,
    startSeconds: number,
    endSeconds: number,
    cropTimeline?: CropTimeline,
  ): Promise<void> {
    if (
      !Number.isFinite(startSeconds) ||
      !Number.isFinite(endSeconds) ||
      startSeconds < 0 ||
      endSeconds <= startSeconds
    ) {
      throw new Error('Invalid clip start or end time.');
    }

    const duration = endSeconds - startSeconds;

    const cropCommandsPath = cropTimeline
      ? join(dirname(outputPath), `${basename(outputPath)}.crop.txt`)
      : undefined;

    if (cropTimeline && cropCommandsPath) {
      await writeFile(
        cropCommandsPath,
        this.generateCropCommands(cropTimeline, startSeconds, endSeconds),
        'utf8',
      );
    }

    const videoFilter =
      cropTimeline && cropCommandsPath
        ? `sendcmd=f=${cropCommandsPath},crop@dyn=${cropTimeline.cropWidth}:${cropTimeline.cropHeight}:0:0,scale=1080:1920,setsar=1`
        : 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1';

    try {
      const encoder = await this.getVideoEncoder();

      const commonArgs = [
        '-nostdin',
        '-y',
        '-v',
        'error',
        '-ss',
        String(startSeconds),
        '-i',
        inputPath,
        '-t',
        String(duration),
        '-map',
        '0:v:0',
        '-map',
        '0:a?',
      ];

      const outputArgs = [
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-movflags',
        '+faststart',
        outputPath,
      ];

      const cpuArgs = [
        ...commonArgs,
        '-vf',
        videoFilter,
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '23',
        '-pix_fmt',
        'yuv420p',
        ...outputArgs,
      ];

      const vaapiArgs = [
        '-init_hw_device',
        `vaapi=va:${encoder.device}`,
        '-filter_hw_device',
        'va',
        ...commonArgs,
        '-vf',
        `${videoFilter},format=nv12,hwupload`,
        '-c:v',
        'h264_vaapi',
        '-rc_mode',
        'CQP',
        '-qp',
        '26',
        ...outputArgs,
      ];

      try {
        await execFileAsync(
          'ffmpeg',
          encoder.type === 'vaapi' ? vaapiArgs : cpuArgs,
          {
            maxBuffer: 10 * 1024 * 1024,
          },
        );
      } catch (error) {
        if (encoder.type !== 'vaapi' || !encoder.allowFallback) {
          throw error;
        }

        await execFileAsync('ffmpeg', cpuArgs, {
          maxBuffer: 10 * 1024 * 1024,
        });
      }
    } finally {
      if (cropCommandsPath) {
        const debugDir = join(process.cwd(), 'vision', 'debug');

        await mkdir(debugDir, { recursive: true });

        await writeFile(
          join(debugDir, basename(cropCommandsPath)),
          await readFile(cropCommandsPath),
        );

        await unlink(cropCommandsPath).catch(() => {});
      }
    }
  }

  async extractAudio(inputPath: string, outputPath: string): Promise<void> {
    await execFileAsync(
      'ffmpeg',
      [
        '-nostdin',
        '-y',
        '-v',
        'error',
        '-i',
        inputPath,
        '-map',
        '0:a:0',
        '-vn',
        '-ac',
        '1',
        '-ar',
        '16000',
        '-c:a',
        'libmp3lame',
        '-b:a',
        '64k',
        outputPath,
      ],
      {
        maxBuffer: 10 * 1024 * 1024,
      },
    );
  }
}
