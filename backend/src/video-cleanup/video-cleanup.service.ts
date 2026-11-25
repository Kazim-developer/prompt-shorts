import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { R2StorageService } from '../storage/r2-storage.service.js';

import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class VideoCleanupService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: R2StorageService,

    @InjectQueue('video-processing')
    private readonly videoQueue: Queue,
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
      },
    });
  }

  private async isProcessingJobActive(
    videoId: string,
    processingLeaseExpiresAt: Date | null,
  ): Promise<boolean> {
    if (processingLeaseExpiresAt && processingLeaseExpiresAt > new Date()) {
      return true;
    }

    const job = await this.videoQueue.getJob(videoId);

    if (!job) {
      return false;
    }

    const state = await job.getState();

    return state === 'active';
  }

  private async deleteVideo(videoId: string, sourceKey: string): Promise<void> {
    await this.storage.deleteFile(sourceKey);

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

    console.log(`Found ${expiredVideos.length} expired videos.`);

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
        );

        if (processing) {
          console.log(
            `Skipping cleanup because processing is still active: ${video.id}`,
          );
          continue;
        }

        // Delete R2 objects and then the database record.
        await this.deleteVideo(video.id, video.sourceKey);

        console.log(`Successfully cleaned up video: ${video.id}`);
      } catch (error) {
        console.error(`Cleanup failed for video ${video.id}:`, error);
      }
    }
  }
}
