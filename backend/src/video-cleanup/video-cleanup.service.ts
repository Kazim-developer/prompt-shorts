import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { R2StorageService } from '../storage/r2-storage.service.js';

import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class VideoCleanupService {
  private readonly logger = new Logger(VideoCleanupService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: R2StorageService,

    @InjectQueue('video-processing')
    private readonly videoQueue: Queue,

    @InjectQueue('clip-uploads')
    private readonly clipUploadQueue: Queue,
  ) {}

  async findExpiredVideos() {
    return this.prisma.video.findMany({
      where: {
        expiresAt: {
          lte: new Date(),
        },
      },
      select: {
        id: true,
        sourceKey: true,
        expiresAt: true,
        deletedAt: true,
        processingLeaseExpiresAt: true,
        clips: {
          where: {
            status: 'UPLOADING',
          },
          select: {
            id: true,
          },
        },
      },
    });
  }

  private async isProcessingJobActive(
    videoId: string,
    processingLeaseExpiresAt: Date | null,
    clipIds: string[],
  ): Promise<boolean> {
    if (processingLeaseExpiresAt && processingLeaseExpiresAt > new Date()) {
      return true;
    }

    const processingJob = await this.videoQueue.getJob(videoId);

    if (processingJob && (await processingJob.getState()) === 'active') {
      return true;
    }

    if (clipIds.length === 0) {
      return false;
    }

    const activeUploadJobs = await this.clipUploadQueue.getJobs(
      ['active', 'waiting', 'delayed', 'waiting-children'],
      0,
      -1,
    );

    const uploadingClipIds = new Set(clipIds);

    return activeUploadJobs.some((uploadJob) =>
      uploadingClipIds.has(uploadJob.data.clipId),
    );
  }

  private async deleteVideo(videoId: string, sourceKey: string): Promise<void> {
    await this.prisma.$transaction(
      async (tx) => {
        // Serialize cleanup and new extraction operations for this source.
        await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(
          hashtextextended(${sourceKey}, 0)
        )
      `;

        // Check references only after acquiring the lock.
        const otherReferences = await tx.video.count({
          where: {
            sourceKey,
            id: {
              not: videoId,
            },
          },
        });

        // Preserve the source if another video record references it.
        if (otherReferences === 0) {
          await this.storage.deleteFile(sourceKey);
        }
      },
      {
        isolationLevel: 'ReadCommitted',
      },
    );

    // Each extraction has its own clip directory.
    await this.storage.deleteFilesByPrefix(`videos/${videoId}/`);

    const result = await this.prisma.video.deleteMany({
      where: {
        id: videoId,
        deletedAt: {
          not: null,
        },
      },
    });

    if (result.count === 0) {
      throw new Error(`Database record was not deleted for video: ${videoId}`);
    }
  }

  private async markVideoForDeletion(videoId: string): Promise<boolean> {
    const result = await this.prisma.video.updateMany({
      where: {
        id: videoId,
        expiresAt: {
          lte: new Date(),
        },
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
      },
    });

    return result.count > 0;
  }

  async cleanupExpiredVideos(): Promise<void> {
    const expiredVideos = await this.findExpiredVideos();

    this.logger.log(`Found ${expiredVideos.length} expired videos.`);

    for (const video of expiredVideos) {
      try {
        // Mark the video for deletion if it hasn't been marked already.
        if (!video.deletedAt) {
          const marked = await this.markVideoForDeletion(video.id);

          if (!marked) {
            continue;
          }
        }

        // Wait until processing has completely stopped.
        const processing = await this.isProcessingJobActive(
          video.id,
          video.processingLeaseExpiresAt,
          video.clips.map((clip) => clip.id),
        );

        if (processing) {
          this.logger.log(
            `Skipping cleanup because processing is still active: ${video.id}`,
          );
          continue;
        }

        // Delete R2 objects and then the database record.
        await this.deleteVideo(video.id, video.sourceKey);

        this.logger.log(`Successfully cleaned up video: ${video.id}`);
      } catch (error) {
        this.logger.error(
          `Cleanup failed for video ${video.id}:`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }

  async cleanupOrphanedClipObjects(): Promise<void> {
    const videos = await this.prisma.video.findMany({
      where: {
        deletedAt: null,
      },
      select: {
        id: true,
        processingToken: true,
        processingLeaseExpiresAt: true,
      },
    });

    const clips = await this.prisma.clip.findMany({
      select: {
        videoId: true,
        storageKey: true,
      },
    });

    const referencedKeys = new Set(clips.map((clip) => clip.storageKey));

    // Give uploads and database writes time to finish.
    const cutoff = Date.now() - 60 * 60 * 1000;

    let deletedCount = 0;

    for (const video of videos) {
      try {
        const prefix = `videos/${video.id}/`;

        const hasActiveLease =
          video.processingLeaseExpiresAt &&
          video.processingLeaseExpiresAt > new Date();

        const activeAttemptPrefix =
          video.processingToken && hasActiveLease
            ? `${prefix}attempts/${video.processingToken}/`
            : null;

        const files = await this.storage.listFilesByPrefix(prefix);

        for (const file of files) {
          // Never delete objects referenced by the database.
          if (referencedKeys.has(file.key)) {
            continue;
          }

          // Never delete objects belonging to the current attempt.
          if (activeAttemptPrefix && file.key.startsWith(activeAttemptPrefix)) {
            continue;
          }

          // Ignore recently uploaded objects.
          if (!file.lastModified || file.lastModified.getTime() > cutoff) {
            continue;
          }

          await this.storage.deleteFile(file.key);

          deletedCount++;

          this.logger.log(`Deleted orphaned R2 object: ${file.key}`);
        }
      } catch (error) {
        this.logger.error(
          `Orphan cleanup failed for video ${video.id}:`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }

    this.logger.log(
      `Orphan cleanup completed. Deleted ${deletedCount} objects.`,
    );
  }

  async cleanupExpiredAuthRecords(): Promise<void> {
    const now = new Date();

    const [sessions, passwordResetTokens, emailVerificationTokens] =
      await Promise.all([
        this.prisma.session.deleteMany({
          where: {
            expiresAt: {
              lte: now,
            },
          },
        }),

        this.prisma.passwordResetToken.deleteMany({
          where: {
            expiresAt: {
              lte: now,
            },
          },
        }),

        this.prisma.emailVerificationToken.deleteMany({
          where: {
            expiresAt: {
              lte: now,
            },
          },
        }),
      ]);

    this.logger.log('Expired authentication records cleanup completed:', {
      sessions: sessions.count,
      passwordResetTokens: passwordResetTokens.count,
      emailVerificationTokens: emailVerificationTokens.count,
    });
  }
}
