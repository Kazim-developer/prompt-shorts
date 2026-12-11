import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PrismaService } from '../../database/prisma.service.js';
import { R2StorageService } from '../../storage/r2-storage.service.js';
import { MediaService } from '../../media/media.service.js';
import type { CropTimeline } from '../../media/crop-timeline.interface.js';
import { SubscriptionService } from '../../subscription/subscription.service.js';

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
  concurrency: 4,
})
export class ClipUploadProcessor extends WorkerHost {
  private readonly logger = new Logger(ClipUploadProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: R2StorageService,
    private readonly media: MediaService,
    private readonly subscriptionService: SubscriptionService,
  ) {
    super();
  }

  async process(job: Job<ClipUploadJob>): Promise<void> {
    const { clipId, expectedStorageKey } = job.data;

    const clip = await this.prisma.clip.findUnique({
      where: { id: clipId },
      include: { video: true },
    });

    if (!clip || clip.storageKey !== expectedStorageKey) {
      this.logger.warn({
        message: 'Clip upload job is stale or clip no longer exists.',
        clipId,
      });
      return;
    }

    if (clip.status === 'READY') {
      await this.tryCompleteVideo(clip.videoId);
      return;
    }

    if (clip.video.deletedAt || clip.video.status !== 'PROCESSING') {
      this.logger.warn({
        message: 'Skipping upload because video is no longer processing.',
        clipId,
        videoId: clip.videoId,
      });
      return;
    }

    const checkpoint: unknown = clip.video.processingCheckpoint;

    const cropTimelineValue = isRecord(checkpoint)
      ? checkpoint.cropTimeline
      : undefined;

    if (!isCropTimeline(cropTimelineValue)) {
      throw new Error(`Invalid crop timeline for video ${clip.videoId}.`);
    }

    const workDir = await mkdtemp(join(tmpdir(), 'promptshorts-clip-'));
    const inputPath = join(workDir, 'source-video');
    const outputPath = join(workDir, 'clip.mp4');

    let clipMarkedReady = false;

    try {
      this.logger.log({
        message: 'Independent clip extraction started.',
        videoId: clip.videoId,
        clipId,
      });

      await this.storage.downloadFile(clip.video.sourceKey, inputPath);

      await this.media.extractClip(
        inputPath,
        outputPath,
        clip.startTime,
        clip.endTime,
        cropTimelineValue,
      );

      const currentClip = await this.prisma.clip.findUnique({
        where: { id: clipId },
        include: { video: true },
      });

      if (
        !currentClip ||
        currentClip.storageKey !== expectedStorageKey ||
        currentClip.status !== 'UPLOADING' ||
        currentClip.video.deletedAt ||
        currentClip.video.status !== 'PROCESSING'
      ) {
        return;
      }

      const buffer = await readFile(outputPath);

      await this.storage.uploadFile(expectedStorageKey, buffer, 'video/mp4');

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
          clipId,
        });
        return;
      }

      clipMarkedReady = true;

      this.logger.log({
        message: 'Clip uploaded and marked READY.',
        videoId: clip.videoId,
        clipId,
      });

      await this.tryCompleteVideo(clip.videoId);
    } catch (error) {
      const isFinalAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);

      this.logger.error({
        message: 'Clip upload failed.',
        videoId: clip.videoId,
        clipId,
        attempt: job.attemptsMade + 1,
        error: error instanceof Error ? error.message : String(error),
      });

      if (isFinalAttempt && !clipMarkedReady) {
        const failure = await this.prisma.video.updateMany({
          where: {
            id: clip.videoId,
            status: 'PROCESSING',
            deletedAt: null,
          },
          data: {
            status: 'FAILED',
            processingEndedAt: new Date(),
            processingJobId: null,
            processingToken: null,
            processingLeaseExpiresAt: null,
          },
        });

        if (failure.count === 1) {
          try {
            await this.subscriptionService.refundProcessingAllowance(
              clip.videoId,
            );
          } catch (refundError) {
            this.logger.error({
              message: 'Failed to refund processing allowance.',
              videoId: clip.videoId,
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
      await rm(workDir, {
        recursive: true,
        force: true,
      });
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
        message: 'All clips uploaded. Video completed.',
        videoId,
      });
    }
  }
}
