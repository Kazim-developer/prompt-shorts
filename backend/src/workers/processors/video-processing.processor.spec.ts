import { describe, expect, it, vi } from 'vitest';
import { VideoProcessingProcessor } from './video-processing.processor.js';
import { writeFile } from 'node:fs/promises';

describe('VideoProcessingProcessor', () => {
  it('skips a job when its video no longer exists', async () => {
    const prisma = {
      video: {
        findFirst: vi.fn().mockResolvedValue(null),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    };

    const processor = new VideoProcessingProcessor(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      prisma as never,
      {} as never,
      {} as never,
    );

    const job = {
      id: 'test-video-001',
      data: {
        videoId: 'test-video-001',
        sourceKey: 'uploads/account-001/source.mp4',
        prompt: 'Find interesting moments',
      },
      attemptsMade: 0,
      opts: {
        attempts: 3,
      },
    };

    await expect(processor.process(job as never)).resolves.toBeUndefined();

    expect(prisma.video.findFirst).toHaveBeenCalledWith({
      where: {
        id: job.data.videoId,
        sourceKey: job.data.sourceKey,
      },
    });
  });

  it('skips a job when its video is already marked for deletion', async () => {
    const prisma = {
      video: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'test-video-001',
          sourceKey: 'uploads/account-001/source.mp4',
          deletedAt: new Date(),
          status: 'PENDING',
          processingCheckpoint: null,
        }),
      },
    };

    const processor = new VideoProcessingProcessor(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      prisma as never,
      {} as never,
      {} as never,
    );

    const job = {
      id: 'test-video-001',
      data: {
        videoId: 'test-video-001',
        sourceKey: 'uploads/account-001/source.mp4',
        prompt: 'Find interesting moments',
      },
      attemptsMade: 0,
      opts: {
        attempts: 3,
      },
    };

    await expect(processor.process(job as never)).resolves.toBeUndefined();

    expect(prisma.video.findFirst).toHaveBeenCalled();
  });

  it('stops processing when it loses ownership before uploading a clip', async () => {
    const prisma = {
      video: {
        findFirst: vi.fn(),
        updateMany: vi.fn(),
        findUnique: vi.fn(),
      },
      clip: {
        findMany: vi.fn().mockResolvedValue([]),
        findFirst: vi.fn(),
      },
      $transaction: vi.fn(),
    };

    const video = {
      id: 'test-video-001',
      sourceKey: 'uploads/account-001/source.mp4',
      deletedAt: null,
      status: 'PENDING',
      processingCheckpoint: null,
    };

    prisma.video.findFirst
      .mockResolvedValueOnce(video) // Initial video lookup
      .mockResolvedValueOnce({ id: video.id }) // Initial ownership check
      .mockResolvedValueOnce(null); // Ownership lost before clip upload

    prisma.video.updateMany
      .mockResolvedValueOnce({ count: 1 }) // Claim processing job
      .mockResolvedValueOnce({ count: 1 }) // Save transcription checkpoint
      .mockResolvedValueOnce({ count: 1 }) // Save clip selection checkpoint
      .mockResolvedValueOnce({ count: 1 }) // Save crop timeline checkpoint
      .mockResolvedValue({ count: 0 }); // Failure update cannot overwrite deletion state

    const storage = {
      downloadFile: vi.fn().mockResolvedValue(undefined),
      uploadFile: vi.fn().mockResolvedValue(undefined),
      fileExists: vi.fn().mockResolvedValue(true),
    };

    const media = {
      getVideoMetadata: vi.fn().mockResolvedValue({
        durationSeconds: 60,
        width: 1920,
        height: 1080,
        codec: 'h264',
        frameRate: 30,
      }),
      extractAudio: vi.fn().mockResolvedValue(undefined),
      generateCropTimeline: vi.fn().mockResolvedValue({
        cropWidth: 608,
        cropHeight: 1080,
        timeline: [{ timestamp: 0, x: 656 }],
      }),
      extractClip: vi.fn(async (_inputPath: string, outputPath: string) => {
        await writeFile(outputPath, Buffer.from('fake clip'));
      }),
    };

    const clipSelection = {
      selectClips: vi.fn().mockResolvedValue({
        clips: [
          {
            start: 10,
            end: 25,
            title: 'Example clip',
            reason: 'Relevant moment',
          },
        ],
      }),
    };

    const deepgram = {
      transcribeAudio: vi.fn().mockResolvedValue({
        results: {
          channels: [
            {
              alternatives: [
                {
                  words: [
                    { word: 'Hello', start: 0, end: 1 },
                    { word: 'world', start: 1, end: 2 },
                  ],
                },
              ],
            },
          ],
        },
      }),
    };

    const processor = new VideoProcessingProcessor(
      storage as never,
      media as never,
      {} as never,
      clipSelection as never,
      prisma as never,
      deepgram as never,
      {} as never,
    );

    const job = {
      id: 'test-video-001',
      data: {
        videoId: video.id,
        sourceKey: video.sourceKey,
        prompt: 'Find interesting moments',
      },
      attemptsMade: 0,
      opts: {
        attempts: 3,
      },
    };

    await expect(processor.process(job as never)).rejects.toThrow(
      'Processing lease no longer owned',
    );

    expect(storage.uploadFile).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();

    const failureUpdate = prisma.video.updateMany.mock.calls.at(-1)?.[0];

    expect(failureUpdate.where).toMatchObject({
      id: video.id,
      status: 'PROCESSING',
      processingJobId: String(job.id),
      deletedAt: null,
    });
  });
});
