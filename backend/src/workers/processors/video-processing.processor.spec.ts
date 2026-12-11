import { describe, expect, it, vi } from 'vitest';
import { writeFile } from 'node:fs/promises';
import { VideoProcessingProcessor } from './video-processing.processor.js';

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
      prisma as never,
      {} as never,
      {} as never,
      {} as never,
    );

    const job = {
      id: 'test-video-001',
      data: {
        videoId: 'test-video-001',
        sourceKey: 'uploads/account-001/source.mp4',
        sourceHash: 'test-hash',
        prompt: 'Find interesting moments',
      },
      attemptsMade: 0,
      opts: { attempts: 3 },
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
      prisma as never,
      {} as never,
      {} as never,
      {} as never,
    );

    const job = {
      id: 'test-video-001',
      data: {
        videoId: 'test-video-001',
        sourceKey: 'uploads/account-001/source.mp4',
        sourceHash: 'test-hash',
        prompt: 'Find interesting moments',
      },
      attemptsMade: 0,
      opts: { attempts: 3 },
    };

    await expect(processor.process(job as never)).resolves.toBeUndefined();

    expect(prisma.video.findFirst).toHaveBeenCalled();
  });

  it('stops processing when it loses ownership before queueing clip uploads', async () => {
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
      transcriptCache: {
        findUnique: vi.fn(),
        create: vi.fn(),
        updateMany: vi.fn(),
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
      .mockResolvedValueOnce(video)
      .mockResolvedValueOnce({ id: video.id })
      .mockResolvedValueOnce(null);

    prisma.video.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValue({ count: 0 });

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
        videoWidth: 1920,
        videoHeight: 1080,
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

    const clipUploadQueue = {
      add: vi.fn().mockResolvedValue(undefined),
    };

    const subscriptionService = {
      refundProcessingAllowance: vi.fn().mockResolvedValue(undefined),
    };

    const processor = new VideoProcessingProcessor(
      storage as never,
      media as never,
      clipSelection as never,
      prisma as never,
      deepgram as never,
      clipUploadQueue as never,
      subscriptionService as never,
    );

    const job = {
      id: 'test-video-001',
      data: {
        videoId: video.id,
        sourceKey: video.sourceKey,
        sourceHash: 'test-hash',
        prompt: 'Find interesting moments',
      },
      attemptsMade: 0,
      opts: { attempts: 3 },
    };

    await expect(processor.process(job as never)).rejects.toThrow(
      'Processing lease no longer owned',
    );

    expect(storage.uploadFile).not.toHaveBeenCalled();
    expect(clipUploadQueue.add).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();

    const failureUpdate = prisma.video.updateMany.mock.calls.at(-1)?.[0];

    expect(failureUpdate.where).toMatchObject({
      id: video.id,
      status: 'PROCESSING',
      processingJobId: String(job.id),
      deletedAt: null,
    });
  });

  function createHandoffFixture() {
    const videoId = 'test-video-001';
    const sourceKey = 'uploads/account-001/source.mp4';
    const sourceHash = 'test-source-hash';

    const handedOffVideo = {
      id: videoId,
      sourceKey,
      deletedAt: null,
      status: 'PROCESSING',
      processingJobId: null,
      processingToken: null,
      processingLeaseExpiresAt: null,
      processingCheckpoint: {
        clipSelection: {
          clips: [
            {
              start: 10,
              end: 25,
              title: 'Example clip',
              reason: 'Relevant moment',
            },
          ],
        },
        cropTimeline: {
          videoWidth: 1920,
          videoHeight: 1080,
          cropWidth: 608,
          cropHeight: 1080,
          timeline: [{ timestamp: 0, x: 656 }],
        },
      },
    };

    const video = {
      id: videoId,
      sourceKey,
      deletedAt: null,
      status: 'PENDING',
      processingCheckpoint: null,
    };

    const prisma = {
      video: {
        findFirst: vi.fn().mockResolvedValue(video),
        findUnique: vi.fn().mockResolvedValue(handedOffVideo),
        updateMany: vi.fn(),
      },
      clip: {
        count: vi.fn(),
      },
      transcriptCache: {
        findUnique: vi.fn().mockResolvedValue({
          status: 'READY',
          words: [
            { word: 'Hello', start: 0, end: 1 },
            { word: 'world', start: 1, end: 2 },
          ],
          sourceDuration: 60,
        }),
        create: vi.fn(),
        updateMany: vi.fn(),
      },
      $transaction: vi.fn(async (callback) =>
        callback({
          video: {
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
          clip: {
            upsert: vi.fn().mockResolvedValue({ id: 'clip-record-001' }),
          },
        }),
      ),
    };

    const storage = {
      downloadFile: vi.fn().mockResolvedValue(undefined),
    };

    const media = {
      getVideoMetadata: vi.fn().mockResolvedValue({
        durationSeconds: 60,
        width: 1920,
        height: 1080,
        codec: 'h264',
        frameRate: 30,
      }),
      generateCropTimeline: vi.fn().mockResolvedValue({
        videoWidth: 1920,
        videoHeight: 1080,
        cropWidth: 608,
        cropHeight: 1080,
        timeline: [{ timestamp: 0, x: 656 }],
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
      transcribeAudio: vi.fn(),
    };

    const clipUploadQueue = {
      add: vi.fn().mockResolvedValue(undefined),
    };

    const subscriptionService = {
      refundProcessingAllowance: vi.fn().mockResolvedValue(undefined),
    };

    const processor = new VideoProcessingProcessor(
      storage as never,
      media as never,
      clipSelection as never,
      prisma as never,
      deepgram as never,
      clipUploadQueue as never,
      subscriptionService as never,
    );

    const job = {
      id: videoId,
      data: {
        videoId,
        sourceKey,
        sourceHash,
        prompt: 'Find interesting moments',
      },
      attemptsMade: 0,
      opts: { attempts: 3 },
    };

    return {
      processor,
      prisma,
      clipUploadQueue,
      subscriptionService,
      handedOffVideo,
      job,
      videoId,
    };
  }

  it('does not reclaim or fail a video when the post-handoff count fails and clips remain', async () => {
    const fixture = createHandoffFixture();
    const {
      processor,
      prisma,
      clipUploadQueue,
      subscriptionService,
      handedOffVideo,
      job,
      videoId,
    } = fixture;

    // First attempt: claim, save checkpoints, then release the lease.
    prisma.video.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 })
      // Retry: the video is already handed off, so the claim fails.
      .mockResolvedValueOnce({ count: 0 });

    prisma.clip.count
      .mockRejectedValueOnce(new Error('Temporary database failure'))
      .mockResolvedValueOnce(1);

    await expect(processor.process(job as never)).rejects.toThrow(
      'Temporary database failure',
    );

    expect(clipUploadQueue.add).toHaveBeenCalledTimes(1);

    // Simulate BullMQ retrying the same job.
    job.attemptsMade = 1;

    await expect(processor.process(job as never)).resolves.toBeUndefined();

    expect(prisma.video.findUnique).toHaveBeenCalledWith({
      where: { id: videoId },
    });

    expect(prisma.clip.count).toHaveBeenCalledTimes(2);

    // One main claim on the first attempt and one failed claim on retry.
    expect(prisma.video.updateMany).toHaveBeenCalledTimes(5);

    // The retry must not enqueue another upload job.
    expect(clipUploadQueue.add).toHaveBeenCalledTimes(1);

    // The retry must leave clip workers in charge of completion.
    expect(prisma.video.updateMany).not.toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          processingJobId: null,
          processingToken: null,
          processingLeaseExpiresAt: null,
        }),
        data: expect.objectContaining({
          status: 'COMPLETED',
        }),
      }),
    );

    expect(
      subscriptionService.refundProcessingAllowance,
    ).not.toHaveBeenCalled();
    expect(handedOffVideo.status).toBe('PROCESSING');
  });

  it('marks a handed-off video completed on retry when no uploading clips remain', async () => {
    const fixture = createHandoffFixture();
    const {
      processor,
      prisma,
      clipUploadQueue,
      subscriptionService,
      job,
      videoId,
    } = fixture;

    prisma.video.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 })
      // Retry cannot claim the already-handed-off video.
      .mockResolvedValueOnce({ count: 0 })
      // Retry reconciliation completes the video.
      .mockResolvedValueOnce({ count: 1 });

    prisma.clip.count
      .mockRejectedValueOnce(new Error('Temporary database failure'))
      .mockResolvedValueOnce(0);

    await expect(processor.process(job as never)).rejects.toThrow(
      'Temporary database failure',
    );

    job.attemptsMade = 1;

    await expect(processor.process(job as never)).resolves.toBeUndefined();

    expect(prisma.clip.count).toHaveBeenCalledTimes(2);
    expect(clipUploadQueue.add).toHaveBeenCalledTimes(1);

    const completionCall = prisma.video.updateMany.mock.calls.at(-1)?.[0];

    expect(completionCall.where).toMatchObject({
      id: videoId,
      status: 'PROCESSING',
      processingJobId: null,
      processingToken: null,
      processingLeaseExpiresAt: null,
      deletedAt: null,
    });

    expect(completionCall.data).toMatchObject({
      status: 'COMPLETED',
    });

    expect(
      subscriptionService.refundProcessingAllowance,
    ).not.toHaveBeenCalled();
  });
});
