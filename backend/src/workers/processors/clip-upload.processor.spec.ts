import { describe, expect, it, vi } from 'vitest';
import { writeFile } from 'node:fs/promises';

import { ClipUploadProcessor } from './clip-upload.processor.js';

const videoId = 'video-001';
const clipId = 'clip-001';
const sourceKey = 'uploads/account-001/source.mp4';
const sourceHash = 'source-hash-001';
const cachedSourcePath = '/cache/source-hash-001.source';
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
      sourceKey,
      sourceHash,
      sourceFileId: 'source-file-001',
      status: 'PROCESSING',
      deletedAt: null,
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
    sourceArtifactCache: {
      findUnique: vi.fn().mockResolvedValue({
        status: 'READY',
        cropTimeline,
      }),
    },
  };

  const storage = {
    downloadFile: vi.fn(),
    uploadFile: vi.fn(),
    uploadFileFromPath: vi.fn().mockResolvedValue(undefined),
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

  const sourceCache = {
    getOrCreate: vi.fn().mockResolvedValue({
      filePath: cachedSourcePath,
      sourceHash,
      fileSizeBytes: 1024,
      metadata: {
        durationSeconds: 60,
        width: 1920,
        height: 1080,
        frameRate: 30,
      },
    }),
  };

  const processor = new ClipUploadProcessor(
    prisma as never,
    storage as never,
    media as never,
    subscriptionService as never,
    sourceCache as never,
  );

  return {
    processor,
    prisma,
    storage,
    media,
    subscriptionService,
    sourceCache,
  };
}

describe('ClipUploadProcessor', () => {
  it('extracts, uploads, verifies, and marks a clip READY', async () => {
    const { processor, prisma, storage, media, sourceCache } = createMocks();

    const clip = createClip();

    prisma.clip.findUnique.mockResolvedValue(clip);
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

    expect(sourceCache.getOrCreate).toHaveBeenCalledWith(
      'source-file-001',
      sourceKey,
      expect.stringContaining('promptshorts-clip-'),
    );

    expect(prisma.sourceArtifactCache.findUnique).toHaveBeenCalledWith({
      where: { sourceHash },
      select: {
        status: true,
        cropTimeline: true,
      },
    });

    expect(storage.downloadFile).not.toHaveBeenCalled();

    expect(media.extractClip).toHaveBeenCalledWith(
      cachedSourcePath,
      expect.stringContaining('clip-001.mp4'),
      clip.startTime,
      clip.endTime,
      cropTimeline,
    );

    expect(storage.uploadFileFromPath).toHaveBeenCalledWith(
      storageKey,
      expect.stringContaining('clip-001.mp4'),
      'video/mp4',
      Buffer.byteLength('fake clip'),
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
    const { processor, prisma, storage, media, sourceCache } = createMocks();

    prisma.clip.findUnique.mockResolvedValue({
      ...createClip(),
      storageKey: 'videos/old-attempt/clip.mp4',
    });

    await expect(
      processor.process(createJob() as never),
    ).resolves.toBeUndefined();

    expect(sourceCache.getOrCreate).not.toHaveBeenCalled();
    expect(storage.downloadFile).not.toHaveBeenCalled();
    expect(storage.uploadFileFromPath).not.toHaveBeenCalled();
    expect(media.extractClip).not.toHaveBeenCalled();
    expect(prisma.clip.updateMany).not.toHaveBeenCalled();
  });

  it('does not complete the video while other clips are still uploading', async () => {
    const { processor, prisma } = createMocks();

    prisma.clip.findUnique.mockResolvedValue(createClip());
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
    const { processor, prisma, storage, media, sourceCache } = createMocks();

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

    expect(sourceCache.getOrCreate).not.toHaveBeenCalled();
    expect(storage.downloadFile).not.toHaveBeenCalled();
    expect(media.extractClip).not.toHaveBeenCalled();
    expect(storage.uploadFileFromPath).not.toHaveBeenCalled();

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

  it('marks the video FAILED and refunds after the final clip attempt fails', async () => {
    const { processor, prisma, subscriptionService, sourceCache } =
      createMocks();

    prisma.clip.findUnique.mockResolvedValue(createClip());

    const cacheError = new Error('Shared source cache unavailable');
    sourceCache.getOrCreate.mockRejectedValue(cacheError);

    prisma.video.updateMany.mockResolvedValue({ count: 1 });

    await expect(processor.process(createJob(2) as never)).rejects.toThrow(
      'Shared source cache unavailable',
    );

    expect(prisma.video.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: videoId,
          status: 'PROCESSING',
          deletedAt: null,
          processingJobId: null,
          processingToken: null,
          processingLeaseExpiresAt: null,
        }),
        data: expect.objectContaining({
          status: 'FAILED',
        }),
      }),
    );

    expect(subscriptionService.refundProcessingAllowance).toHaveBeenCalledWith(
      videoId,
    );
  });

  it('does not mark the video FAILED or refund when an attempt is not final', async () => {
    const { processor, prisma, subscriptionService, sourceCache } =
      createMocks();

    prisma.clip.findUnique.mockResolvedValue(createClip());

    sourceCache.getOrCreate.mockRejectedValue(
      new Error('Temporary cache failure'),
    );

    await expect(processor.process(createJob(0) as never)).rejects.toThrow(
      'Temporary cache failure',
    );

    expect(prisma.video.updateMany).not.toHaveBeenCalled();

    expect(
      subscriptionService.refundProcessingAllowance,
    ).not.toHaveBeenCalled();
  });

  it('marks the video FAILED and refunds after the final clip attempt fails', async () => {
    const { processor, prisma, subscriptionService, sourceCache } =
      createMocks();

    prisma.clip.findUnique.mockResolvedValue(createClip());

    sourceCache.getOrCreate.mockRejectedValue(
      new Error('Shared source cache unavailable'),
    );

    prisma.video.updateMany.mockResolvedValue({ count: 1 });

    await expect(processor.process(createJob(2) as never)).rejects.toThrow(
      'Shared source cache unavailable',
    );

    expect(prisma.video.updateMany).toHaveBeenCalledWith({
      where: {
        id: videoId,
        status: 'PROCESSING',
        deletedAt: null,
        processingJobId: null,
        processingToken: null,
        processingLeaseExpiresAt: null,
      },
      data: {
        status: 'FAILED',
        processingEndedAt: expect.any(Date),
      },
    });

    expect(subscriptionService.refundProcessingAllowance).toHaveBeenCalledWith(
      videoId,
    );
  });
});
