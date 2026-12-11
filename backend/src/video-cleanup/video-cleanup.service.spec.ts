import { describe, expect, it, vi } from 'vitest';
import { VideoCleanupService } from './video-cleanup.service.js';
import type { PrismaService } from '../database/prisma.service.js';
import type { R2StorageService } from '../storage/r2-storage.service.js';
import type { Queue } from 'bullmq';

function createTransactionMock(count: ReturnType<typeof vi.fn>) {
  return vi.fn(
    async (
      callback: (tx: {
        $executeRaw: ReturnType<typeof vi.fn>;
        video: {
          count: typeof count;
        };
      }) => Promise<unknown>,
    ) =>
      callback({
        $executeRaw: vi.fn().mockResolvedValue(0),
        video: {
          count,
        },
      }),
  );
}

describe('VideoCleanupService', () => {
  it('deletes old orphaned objects and preserves protected objects', async () => {
    const videoId = 'test-video-001';
    const processingToken = 'active-token';

    const oldOrphanKey = `videos/${videoId}/old-orphan.mp4`;
    const referencedKey = `videos/${videoId}/referenced-clip.mp4`;
    const activeAttemptKey = `videos/${videoId}/attempts/${processingToken}/clips/clip-002.mp4`;
    const recentOrphanKey = `videos/${videoId}/recent-orphan.mp4`;

    const now = Date.now();

    const prisma = {
      video: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: videoId,
            processingToken,
            processingLeaseExpiresAt: new Date(Date.now() + 60_000),
          },
        ]),
      },
      clip: {
        findMany: vi
          .fn()
          .mockResolvedValue([{ videoId, storageKey: referencedKey }]),
      },
    };

    const storage = {
      listFilesByPrefix: vi.fn().mockResolvedValue([
        { key: oldOrphanKey, lastModified: new Date(now - 2 * 60 * 60 * 1000) },
        {
          key: referencedKey,
          lastModified: new Date(now - 2 * 60 * 60 * 1000),
        },
        {
          key: activeAttemptKey,
          lastModified: new Date(now - 2 * 60 * 60 * 1000),
        },
        { key: recentOrphanKey, lastModified: new Date(now - 5 * 60 * 1000) },
      ]),
      deleteFile: vi.fn().mockResolvedValue(undefined),
    };

    const service = new VideoCleanupService(
      prisma as unknown as PrismaService,
      storage as unknown as R2StorageService,
      {} as Queue,
      {} as Queue,
    );

    await service.cleanupOrphanedClipObjects();

    expect(storage.deleteFile).toHaveBeenCalledTimes(1);
    expect(storage.deleteFile).toHaveBeenCalledWith(oldOrphanKey);
    expect(storage.deleteFile).not.toHaveBeenCalledWith(referencedKey);
    expect(storage.deleteFile).not.toHaveBeenCalledWith(activeAttemptKey);
    expect(storage.deleteFile).not.toHaveBeenCalledWith(recentOrphanKey);
  });

  it('deletes orphaned objects from an expired processing attempt', async () => {
    const videoId = 'test-video-expired';
    const processingToken = 'expired-token';

    const expiredAttemptKey = `videos/${videoId}/attempts/${processingToken}/clips/clip-001.mp4`;

    const prisma = {
      video: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: videoId,
            processingToken,
            processingLeaseExpiresAt: new Date(Date.now() - 60_000),
          },
        ]),
      },
      clip: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    };

    const storage = {
      listFilesByPrefix: vi.fn().mockResolvedValue([
        {
          key: expiredAttemptKey,
          lastModified: new Date(Date.now() - 2 * 60 * 60 * 1000),
        },
      ]),
      deleteFile: vi.fn().mockResolvedValue(undefined),
    };

    const service = new VideoCleanupService(
      prisma as unknown as PrismaService,
      storage as unknown as R2StorageService,
      {} as Queue,
      {} as Queue,
    );

    await service.cleanupOrphanedClipObjects();

    expect(storage.deleteFile).toHaveBeenCalledTimes(1);
    expect(storage.deleteFile).toHaveBeenCalledWith(expiredAttemptKey);
  });

  it('does not delete a video while its processing lease is valid', async () => {
    const videoId = 'test-video-002';

    const prisma = {
      video: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: videoId,
            sourceKey: 'uploads/account-001/source.mp4',
            expiresAt: new Date(),
            deletedAt: null,
            processingLeaseExpiresAt: new Date(Date.now() + 60_000),
            clips: [],
          },
        ]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        count: vi.fn().mockResolvedValue(0),
        deleteMany: vi.fn(),
      },
    };

    const storage = {
      deleteFile: vi.fn(),
      deleteFilesByPrefix: vi.fn(),
    };

    const videoQueue = {
      getJob: vi.fn(),
    };

    const service = new VideoCleanupService(
      prisma as unknown as PrismaService,
      storage as unknown as R2StorageService,
      videoQueue as unknown as Queue,
      {
        getJobs: vi.fn().mockResolvedValue([]),
      } as unknown as Queue,
    );

    await service.cleanupExpiredVideos();

    expect(prisma.video.updateMany).toHaveBeenCalled();
    expect(videoQueue.getJob).not.toHaveBeenCalled();
    expect(storage.deleteFile).not.toHaveBeenCalled();
    expect(storage.deleteFilesByPrefix).not.toHaveBeenCalled();
  });

  it('does not delete a video while its BullMQ job is active', async () => {
    const videoId = 'test-video-003';

    const prisma = {
      video: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: videoId,
            sourceKey: 'uploads/account-001/source.mp4',
            expiresAt: new Date(),
            deletedAt: null,
            processingLeaseExpiresAt: new Date(Date.now() - 60_000),
            clips: [],
          },
        ]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        count: vi.fn().mockResolvedValue(0),
        deleteMany: vi.fn(),
      },
    };

    const storage = {
      deleteFile: vi.fn(),
      deleteFilesByPrefix: vi.fn(),
    };

    const videoQueue = {
      getJob: vi.fn().mockResolvedValue({
        getState: vi.fn().mockResolvedValue('active'),
      }),
    };

    const service = new VideoCleanupService(
      prisma as unknown as PrismaService,
      storage as unknown as R2StorageService,
      videoQueue as unknown as Queue,
      {
        getJobs: vi.fn().mockResolvedValue([]),
      } as unknown as Queue,
    );

    await service.cleanupExpiredVideos();

    expect(videoQueue.getJob).toHaveBeenCalledWith(videoId);
    expect(storage.deleteFile).not.toHaveBeenCalled();
    expect(storage.deleteFilesByPrefix).not.toHaveBeenCalled();
    expect(prisma.video.deleteMany).not.toHaveBeenCalled();
  });

  it('deletes an expired video when no processing job is active', async () => {
    const videoId = 'test-video-004';
    const sourceKey = 'uploads/account-001/source.mp4';

    const count = vi.fn().mockResolvedValue(0);

    const prisma = {
      $transaction: createTransactionMock(count),
      video: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: videoId,
            sourceKey,
            expiresAt: new Date(),
            deletedAt: null,
            processingLeaseExpiresAt: null,
            clips: [],
          },
        ]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        count,
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };

    const storage = {
      deleteFile: vi.fn().mockResolvedValue(undefined),
      deleteFilesByPrefix: vi.fn().mockResolvedValue(undefined),
    };

    const videoQueue = {
      getJob: vi.fn().mockResolvedValue(null),
    };

    const service = new VideoCleanupService(
      prisma as unknown as PrismaService,
      storage as unknown as R2StorageService,
      videoQueue as unknown as Queue,
      {
        getJobs: vi.fn().mockResolvedValue([]),
      } as unknown as Queue,
    );

    await service.cleanupExpiredVideos();

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(prisma.$transaction.mock.calls[0][0]).toBeDefined();
    expect(count).toHaveBeenCalledWith({
      where: {
        sourceKey,
        id: {
          not: videoId,
        },
      },
    });
    expect(storage.deleteFile).toHaveBeenCalledWith(sourceKey);
    expect(storage.deleteFilesByPrefix).toHaveBeenCalledWith(
      `videos/${videoId}/`,
    );
    expect(prisma.video.deleteMany).toHaveBeenCalled();
  });

  it('preserves the database record when R2 deletion fails', async () => {
    const videoId = 'test-video-005';
    const sourceKey = 'uploads/account-001/source.mp4';

    const count = vi.fn().mockResolvedValue(0);

    const prisma = {
      $transaction: createTransactionMock(count),
      video: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: videoId,
            sourceKey,
            expiresAt: new Date(),
            deletedAt: null,
            processingLeaseExpiresAt: null,
            clips: [],
          },
        ]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        count,
        deleteMany: vi.fn(),
      },
    };

    const storage = {
      deleteFile: vi.fn().mockRejectedValue(new Error('R2 unavailable')),
      deleteFilesByPrefix: vi.fn(),
    };

    const videoQueue = {
      getJob: vi.fn().mockResolvedValue(null),
    };

    const service = new VideoCleanupService(
      prisma as unknown as PrismaService,
      storage as unknown as R2StorageService,
      videoQueue as unknown as Queue,
      {
        getJobs: vi.fn().mockResolvedValue([]),
      } as unknown as Queue,
    );

    await service.cleanupExpiredVideos();

    expect(storage.deleteFile).toHaveBeenCalledWith(sourceKey);
    expect(storage.deleteFilesByPrefix).not.toHaveBeenCalled();
    expect(prisma.video.deleteMany).not.toHaveBeenCalled();
  });

  it('preserves the database record when prefix deletion fails', async () => {
    const videoId = 'test-video-006';
    const sourceKey = 'uploads/account-001/source.mp4';

    const count = vi.fn().mockResolvedValue(0);

    const prisma = {
      $transaction: createTransactionMock(count),
      video: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: videoId,
            sourceKey,
            expiresAt: new Date(),
            deletedAt: null,
            processingLeaseExpiresAt: null,
            clips: [],
          },
        ]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        count,
        deleteMany: vi.fn(),
      },
    };

    const storage = {
      deleteFile: vi.fn().mockResolvedValue(undefined),
      deleteFilesByPrefix: vi
        .fn()
        .mockRejectedValue(new Error('R2 prefix deletion failed')),
    };

    const videoQueue = {
      getJob: vi.fn().mockResolvedValue(null),
    };

    const service = new VideoCleanupService(
      prisma as unknown as PrismaService,
      storage as unknown as R2StorageService,
      videoQueue as unknown as Queue,
      {
        getJobs: vi.fn().mockResolvedValue([]),
      } as unknown as Queue,
    );

    await service.cleanupExpiredVideos();

    expect(storage.deleteFile).toHaveBeenCalledWith(sourceKey);
    expect(storage.deleteFilesByPrefix).toHaveBeenCalledWith(
      `videos/${videoId}/`,
    );
    expect(prisma.video.deleteMany).not.toHaveBeenCalled();
  });

  it('preserves a source file when another video record shares its source key', async () => {
    const expiredVideoId = 'test-video-shared-expired';
    const sourceKey = 'uploads/account-001/shared-source.mp4';

    const count = vi.fn().mockResolvedValue(1);

    const prisma = {
      $transaction: createTransactionMock(count),
      video: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: expiredVideoId,
            sourceKey,
            expiresAt: new Date(),
            deletedAt: null,
            processingLeaseExpiresAt: null,
            clips: [],
          },
        ]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        count,
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };

    const storage = {
      deleteFile: vi.fn().mockResolvedValue(undefined),
      deleteFilesByPrefix: vi.fn().mockResolvedValue(undefined),
    };

    const videoQueue = {
      getJob: vi.fn().mockResolvedValue(null),
    };

    const service = new VideoCleanupService(
      prisma as unknown as PrismaService,
      storage as unknown as R2StorageService,
      videoQueue as unknown as Queue,
      {
        getJobs: vi.fn().mockResolvedValue([]),
      } as unknown as Queue,
    );

    await service.cleanupExpiredVideos();

    expect(count).toHaveBeenCalled();
    expect(storage.deleteFile).not.toHaveBeenCalledWith(sourceKey);
    expect(storage.deleteFilesByPrefix).toHaveBeenCalledWith(
      `videos/${expiredVideoId}/`,
    );
    expect(prisma.video.deleteMany).toHaveBeenCalled();
  });
});
