import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PrismaService } from '../../database/prisma.service.js';
import { R2StorageService } from '../../storage/r2-storage.service.js';
import { MediaService } from '../../media/media.service.js';
import type { CropTimeline } from '../../media/crop-timeline.interface.js';
import { SubscriptionService } from '../../subscription/subscription.service.js';
import { SourceCacheService } from '../../source-cache/source-cache.service.js';
import { createProcessingWorkDir } from '../utils/processing-temp.util.js';

type ClipUploadJob = {
  clipId: string;
  expectedStorageKey: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCropTimeline(value: unknown): value is CropTimeline {
  if (!isRecord(value) || !Array.isArray(value.timeline)) {
    return false;
  }

  const dimensions = [
    value.videoWidth,
    value.videoHeight,
    value.cropWidth,
    value.cropHeight,
  ];

  return (
    dimensions.every(
      (item) => typeof item === 'number' && Number.isFinite(item) && item > 0,
    ) &&
    value.timeline.length > 0 &&
    value.timeline.every(
      (item) =>
        isRecord(item) &&
        typeof item.timestamp === 'number' &&
        Number.isFinite(item.timestamp) &&
        typeof item.x === 'number' &&
        Number.isFinite(item.x),
    )
  );
}

@Processor('clip-uploads', {
  concurrency: 10,
})
export class ClipUploadProcessor extends WorkerHost {
  private readonly logger = new Logger(ClipUploadProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: R2StorageService,
    private readonly media: MediaService,
    private readonly subscriptionService: SubscriptionService,
    private readonly sourceCache: SourceCacheService,
  ) {
    super();
  }

  async process(job: Job<ClipUploadJob>): Promise<void> {
    const { clipId, expectedStorageKey } = job.data;

    if (!clipId || !expectedStorageKey) {
      throw new Error('Invalid individual clip upload job payload.');
    }

    const clip = await this.prisma.clip.findUnique({
      where: { id: clipId },
      include: {
        video: {
          select: {
            id: true,
            status: true,
            deletedAt: true,
            sourceKey: true,
            sourceHash: true,
            sourceFileId: true,
          },
        },
      },
    });

    if (!clip) {
      this.logger.warn({
        message: 'Clip upload skipped because clip no longer exists.',
        clipId,
      });
      return;
    }

    const video = clip.video;

    if (
      clip.storageKey !== expectedStorageKey ||
      video.status !== 'PROCESSING' ||
      video.deletedAt
    ) {
      this.logger.warn({
        message:
          'Clip upload skipped because clip or video is no longer eligible.',
        videoId: video.id,
        clipId,
      });
      return;
    }

    if (clip.status === 'READY') {
      await this.tryCompleteVideo(video.id);
      return;
    }

    if (clip.status !== 'UPLOADING') {
      return;
    }

    let workDir: string | undefined;

    try {
      workDir = await createProcessingWorkDir('promptshorts-clip-');

      if (!video.sourceFileId || !video.sourceHash) {
        throw new Error(
          `Missing source cache information for video ${video.id}.`,
        );
      }

      const cachedSource = await this.sourceCache.getOrCreate(
        video.sourceFileId,
        video.sourceKey,
        workDir,
      );

      if (cachedSource.sourceHash !== video.sourceHash) {
        throw new Error(`Source hash mismatch for video ${video.id}.`);
      }

      const artifactCache = await this.prisma.sourceArtifactCache.findUnique({
        where: { sourceHash: video.sourceHash },
        select: {
          status: true,
          cropTimeline: true,
        },
      });

      if (
        !artifactCache ||
        artifactCache.status !== 'READY' ||
        !isCropTimeline(artifactCache.cropTimeline)
      ) {
        throw new Error(
          `Shared crop timeline is unavailable for video ${video.id}.`,
        );
      }

      const outputPath = join(workDir, `${clip.id}.mp4`);

      this.logger.log({
        message: 'Independent clip extraction started.',
        videoId: video.id,
        clipId,
        clipNumber: clip.clipIndex,
        jobId: job.id,
      });

      await this.media.extractClip(
        cachedSource.filePath,
        outputPath,
        clip.startTime,
        clip.endTime,
        artifactCache.cropTimeline,
      );

      const outputStats = await stat(outputPath);

      if (!outputStats.isFile() || outputStats.size <= 0) {
        throw new Error(`Generated clip is empty or invalid: ${clipId}`);
      }

      const currentVideo = await this.prisma.video.findUnique({
        where: { id: video.id },
        select: {
          status: true,
          deletedAt: true,
        },
      });

      if (
        !currentVideo ||
        currentVideo.status !== 'PROCESSING' ||
        currentVideo.deletedAt
      ) {
        this.logger.warn({
          message: 'Clip upload stopped because video is no longer processing.',
          videoId: video.id,
          clipId,
        });
        return;
      }

      await this.storage.uploadFileFromPath(
        expectedStorageKey,
        outputPath,
        'video/mp4',
        outputStats.size,
      );

      const uploaded = await this.storage.fileExists(expectedStorageKey);

      if (!uploaded) {
        throw new Error(`Clip upload verification failed: ${clipId}`);
      }

      const markedReady = await this.prisma.clip.updateMany({
        where: {
          id: clipId,
          storageKey: expectedStorageKey,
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

      if (markedReady.count === 0) {
        this.logger.warn({
          message: 'Clip changed before it could be marked READY.',
          videoId: video.id,
          clipId,
        });
        return;
      }

      this.logger.log({
        message: 'Independent clip uploaded and marked READY.',
        videoId: video.id,
        clipId,
        clipNumber: clip.clipIndex,
      });

      await this.tryCompleteVideo(video.id);
    } catch (error) {
      const isFinalAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);

      this.logger.error({
        message: 'Independent clip upload failed.',
        videoId: video.id,
        clipId,
        attempt: job.attemptsMade + 1,
        error:
          error instanceof Error
            ? {
                name: error.name,
                message: error.message,
                stack: error.stack,
              }
            : String(error),
      });

      if (isFinalAttempt) {
        const failure = await this.prisma.video.updateMany({
          where: {
            id: video.id,
            status: 'PROCESSING',
            deletedAt: null,
            processingJobId: null,
            processingToken: null,
            processingLeaseExpiresAt: null,
          },
          data: {
            status: 'FAILED',
            processingEndedAt: new Date(),
          },
        });

        if (failure.count === 1) {
          try {
            await this.subscriptionService.refundProcessingAllowance(video.id);
          } catch (refundError) {
            this.logger.error({
              message: 'Failed to refund processing allowance.',
              videoId: video.id,
              error:
                refundError instanceof Error
                  ? refundError.message
                  : String(refundError),
            });
          }
        }
      }

      throw error;
    } finally {
      if (workDir) {
        await rm(workDir, {
          recursive: true,
          force: true,
        });
      }
    }
  }

  private async tryCompleteVideo(videoId: string): Promise<void> {
    const video = await this.prisma.video.findUnique({
      where: { id: videoId },
      select: {
        status: true,
        deletedAt: true,
        processingJobId: true,
        processingToken: true,
        processingLeaseExpiresAt: true,
      },
    });

    if (
      !video ||
      video.status !== 'PROCESSING' ||
      video.deletedAt ||
      video.processingJobId !== null ||
      video.processingToken !== null ||
      video.processingLeaseExpiresAt !== null
    ) {
      return;
    }

    const pendingClips = await this.prisma.clip.count({
      where: {
        videoId,
        status: 'UPLOADING',
      },
    });

    if (pendingClips > 0) {
      return;
    }

    const completed = await this.prisma.video.updateMany({
      where: {
        id: videoId,
        status: 'PROCESSING',
        deletedAt: null,
        processingJobId: null,
        processingToken: null,
        processingLeaseExpiresAt: null,
      },
      data: {
        status: 'COMPLETED',
        processingEndedAt: new Date(),
      },
    });

    if (completed.count === 1) {
      this.logger.log({
        message: 'All independent clips uploaded. Video completed.',
        videoId,
      });
    }
  }
}
