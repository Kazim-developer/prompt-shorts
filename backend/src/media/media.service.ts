import { Injectable } from '@nestjs/common';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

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

  async extractClip(
    inputPath: string,
    outputPath: string,
    startSeconds: number,
    endSeconds: number,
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

    await execFileAsync(
      'ffmpeg',
      [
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
        '-vf',
        'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '23',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-movflags',
        '+faststart',
        outputPath,
      ],
      {
        maxBuffer: 10 * 1024 * 1024,
      },
    );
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
