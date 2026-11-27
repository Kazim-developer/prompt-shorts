import { describe, expect, it, vi } from 'vitest';
import { VideoCleanupService } from './video-cleanup.service.js';
import type { PrismaService } from '../database/prisma.service.js';
import type { R2StorageService } from '../storage/r2-storage.service.js';
import type { Queue } from 'bullmq';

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
        findMany: vi.fn().mockResolvedValue([{ id: videoId, processingToken }]),
      },
      clip: {
        findMany: vi
          .fn()
          .mockResolvedValue([{ videoId, storageKey: referencedKey }]),
      },
    };

    const storage = {
      listFilesByPrefix: vi.fn().mockResolvedValue([
        {
          key: oldOrphanKey,
          lastModified: new Date(now - 2 * 60 * 60 * 1000),
        },
        {
          key: referencedKey,
          lastModified: new Date(now - 2 * 60 * 60 * 1000),
        },
        {
          key: activeAttemptKey,
          lastModified: new Date(now - 2 * 60 * 60 * 1000),
        },
        {
          key: recentOrphanKey,
          lastModified: new Date(now - 5 * 60 * 1000),
        },
      ]),
      deleteFile: vi.fn().mockResolvedValue(undefined),
    };

    const videoQueue = {};

    const service = new VideoCleanupService(
      prisma as unknown as PrismaService,
      storage as unknown as R2StorageService,
      videoQueue as Queue,
    );

    await service.cleanupOrphanedClipObjects();

    expect(storage.deleteFile).toHaveBeenCalledTimes(1);
    expect(storage.deleteFile).toHaveBeenCalledWith(oldOrphanKey);

    expect(storage.deleteFile).not.toHaveBeenCalledWith(referencedKey);
    expect(storage.deleteFile).not.toHaveBeenCalledWith(activeAttemptKey);
    expect(storage.deleteFile).not.toHaveBeenCalledWith(recentOrphanKey);
  });
});
