import { describe, expect, it, vi } from 'vitest';
import { writeFile } from 'node:fs/promises';

import { ClipUploadProcessor } from './clip-upload.processor.js';

const videoId = 'video-001';
const clipId = 'clip-001';
const storageKey = 'videos/video-001/attempts/token-001/clips/clip-001.mp4';

const cropTimeline = {
  videoWidth: 1920,
  videoHeight: 1080,
  cropWidth: 608,
  cropHeight: 1080,
  timeline: [{ timestamp: 0, x: 656 }],
};

function createClip(status = 'UPLOADING') {
  return {
    id: clipId,
    videoId,
    storageKey,
    status,
    startTime: 10,
    endTime: 25,
    video: {
      id: videoId,
      sourceKey: 'uploads/account-001/source.mp4',
      status: 'PROCESSING',
      deletedAt: null,
      processingCheckpoint: {
        cropTimeline,
      },
      processingJobId: null,
      processingToken: null,
      processingLeaseExpiresAt: null,
    },
  };
}

function createJob(attemptsMade = 0) {
  return {
    data: {
      clipId,
      expectedStorageKey: storageKey,
    },
    attemptsMade,
    opts: {
      attempts: 3,
    },
  };
}

function createMocks() {
  const prisma = {
    clip: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
      count: vi.fn(),
    },
    video: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
  };

  const storage = {
    downloadFile: vi.fn().mockResolvedValue(undefined),
    uploadFile: vi.fn().mockResolvedValue(undefined),
    fileExists: vi.fn().mockResolvedValue(true),
  };

  const media = {
    extractClip: vi.fn(async (_inputPath: string, outputPath: string) => {
      await writeFile(outputPath, Buffer.from('fake clip'));
    }),
  };

  const subscriptionService = {
    refundProcessingAllowance: vi.fn().mockResolvedValue(undefined),
  };

  const processor = new ClipUploadProcessor(
    prisma as never,
    storage as never,
    media as never,
    subscriptionService as never,
  );

  return {
    processor,
    prisma,
    storage,
    media,
    subscriptionService,
  };
}

describe('ClipUploadProcessor', () => {
  it('extracts, uploads, verifies, and marks a clip READY', async () => {
    const { processor, prisma, storage, media } = createMocks();

    const clip = createClip();

    prisma.clip.findUnique
      .mockResolvedValueOnce(clip)
      .mockResolvedValueOnce(clip);

    prisma.clip.updateMany.mockResolvedValue({ count: 1 });

    prisma.video.findUnique.mockResolvedValue({
      status: 'PROCESSING',
      deletedAt: null,
      processingJobId: null,
      processingToken: null,
      processingLeaseExpiresAt: null,
    });

    prisma.clip.count.mockResolvedValue(0);
    prisma.video.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      processor.process(createJob() as never),
    ).resolves.toBeUndefined();

    expect(storage.downloadFile).toHaveBeenCalledWith(
      clip.video.sourceKey,
      expect.stringContaining('source-video'),
    );

    expect(media.extractClip).toHaveBeenCalledWith(
      expect.stringContaining('source-video'),
      expect.stringContaining('clip.mp4'),
      clip.startTime,
      clip.endTime,
      cropTimeline,
    );

    expect(storage.uploadFile).toHaveBeenCalledWith(
      storageKey,
      Buffer.from('fake clip'),
      'video/mp4',
    );

    expect(storage.fileExists).toHaveBeenCalledWith(storageKey);

    expect(prisma.clip.updateMany).toHaveBeenCalledWith({
      where: {
        id: clipId,
        storageKey,
        status: 'UPLOADING',
        video: {
          status: 'PROCESSING',
          deletedAt: null,
        },
      },
      data: {
        status: 'READY',
      },
    });

    expect(prisma.video.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: videoId,
          status: 'PROCESSING',
          processingJobId: null,
          processingToken: null,
          processingLeaseExpiresAt: null,
        }),
        data: expect.objectContaining({
          status: 'COMPLETED',
        }),
      }),
    );
  });

  it('skips a stale job when the clip no longer matches its expected storage key', async () => {
    const { processor, prisma, storage, media } = createMocks();

    prisma.clip.findUnique.mockResolvedValue({
      ...createClip(),
      storageKey: 'videos/old-attempt/clip.mp4',
    });

    await expect(
      processor.process(createJob() as never),
    ).resolves.toBeUndefined();

    expect(storage.downloadFile).not.toHaveBeenCalled();
    expect(storage.uploadFile).not.toHaveBeenCalled();
    expect(media.extractClip).not.toHaveBeenCalled();
    expect(prisma.clip.updateMany).not.toHaveBeenCalled();
  });

  it('does not complete the video while other clips are still uploading', async () => {
    const { processor, prisma } = createMocks();

    const clip = createClip();

    prisma.clip.findUnique
      .mockResolvedValueOnce(clip)
      .mockResolvedValueOnce(clip);

    prisma.clip.updateMany.mockResolvedValue({ count: 1 });

    prisma.video.findUnique.mockResolvedValue({
      status: 'PROCESSING',
      deletedAt: null,
      processingJobId: null,
      processingToken: null,
      processingLeaseExpiresAt: null,
    });

    prisma.clip.count.mockResolvedValue(2);

    await expect(
      processor.process(createJob() as never),
    ).resolves.toBeUndefined();

    expect(prisma.clip.count).toHaveBeenCalledWith({
      where: {
        videoId,
        status: 'UPLOADING',
      },
    });

    expect(prisma.video.updateMany).not.toHaveBeenCalled();
  });

  it('completes the video when a retry finds its clip already READY', async () => {
    const { processor, prisma, storage, media } = createMocks();

    prisma.clip.findUnique.mockResolvedValue(createClip('READY'));

    prisma.video.findUnique.mockResolvedValue({
      status: 'PROCESSING',
      deletedAt: null,
      processingJobId: null,
      processingToken: null,
      processingLeaseExpiresAt: null,
    });

    prisma.clip.count.mockResolvedValue(0);
    prisma.video.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      processor.process(createJob(1) as never),
    ).resolves.toBeUndefined();

    expect(storage.downloadFile).not.toHaveBeenCalled();
    expect(media.extractClip).not.toHaveBeenCalled();
    expect(storage.uploadFile).not.toHaveBeenCalled();

    expect(prisma.video.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: videoId,
          processingToken: null,
        }),
        data: expect.objectContaining({
          status: 'COMPLETED',
        }),
      }),
    );
  });

  it('marks the video FAILED and refunds the allowance after the final upload attempt fails', async () => {
    const { processor, prisma, storage, subscriptionService } = createMocks();

    prisma.clip.findUnique.mockResolvedValue(createClip());

    const uploadError = new Error('Source video download failed');

    storage.downloadFile.mockRejectedValue(uploadError);

    prisma.video.updateMany.mockResolvedValue({ count: 1 });

    await expect(processor.process(createJob(2) as never)).rejects.toThrow(
      'Source video download failed',
    );

    expect(prisma.video.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: videoId,
          status: 'PROCESSING',
          deletedAt: null,
        },
        data: expect.objectContaining({
          status: 'FAILED',
          processingJobId: null,
          processingToken: null,
          processingLeaseExpiresAt: null,
        }),
      }),
    );

    expect(subscriptionService.refundProcessingAllowance).toHaveBeenCalledWith(
      videoId,
    );
  });

  it('does not mark the video FAILED or refund when an upload attempt is not final', async () => {
    const { processor, prisma, storage, subscriptionService } = createMocks();

    prisma.clip.findUnique.mockResolvedValue(createClip());

    storage.downloadFile.mockRejectedValue(
      new Error('Temporary download failure'),
    );

    await expect(processor.process(createJob(0) as never)).rejects.toThrow(
      'Temporary download failure',
    );

    expect(prisma.video.updateMany).not.toHaveBeenCalled();

    expect(
      subscriptionService.refundProcessingAllowance,
    ).not.toHaveBeenCalled();
  });

  it('does not mark the video COMPLETED while the main processing worker still owns its lease', async () => {
    const { processor, prisma, storage, media } = createMocks();

    const clip = createClip();

    prisma.clip.findUnique
      .mockResolvedValueOnce(clip)
      .mockResolvedValueOnce(clip);

    prisma.clip.updateMany.mockResolvedValue({ count: 1 });

    prisma.video.findUnique.mockResolvedValue({
      status: 'PROCESSING',
      deletedAt: null,
      processingJobId: 'main-processing-job',
      processingToken: 'token-001',
      processingLeaseExpiresAt: new Date(Date.now() + 60_000),
    });

    await expect(
      processor.process(createJob() as never),
    ).resolves.toBeUndefined();

    expect(prisma.video.findUnique).toHaveBeenCalled();

    expect(prisma.video.updateMany).not.toHaveBeenCalled();

    expect(storage.uploadFile).toHaveBeenCalled();
    expect(media.extractClip).toHaveBeenCalled();
  });
});
