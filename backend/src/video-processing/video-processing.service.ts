import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../database/prisma.service.js';
import { R2StorageService } from '../storage/r2-storage.service.js';

import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { SubscriptionService } from '../subscription/subscription.service.js';
import { MediaService } from '../media/media.service.js';

@Injectable()
export class VideoProcessingService {
  constructor(
    @InjectQueue('video-processing')
    private readonly videoQueue: Queue,
    private readonly prisma: PrismaService,
    private readonly storage: R2StorageService,
    private readonly subscriptionService: SubscriptionService,
    private readonly media: MediaService,
  ) {}

  async addJob(
    accountId: string,
    sourceKey: string,
    originalFileName: string,
    prompt: string,
    durationSeconds: number,
  ) {
    if (!sourceKey.startsWith(`uploads/${accountId}/`)) {
      throw new BadRequestException('Invalid upload key');
    }

    if (!(await this.storage.fileExists(sourceKey))) {
      throw new BadRequestException('Uploaded video not found in storage');
    }

    const actualFileSizeBytes = await this.storage.getFileSize(sourceKey);

    const video = await this.createVideoWithReservation(
      accountId,
      sourceKey,
      originalFileName,
      prompt,
      durationSeconds,
      actualFileSizeBytes,
    );

    try {
      const job = await this.videoQueue.add(
        'process-video',
        {
          videoId: video.id,
          sourceFileId: video.sourceFileId,
          sourceKey,
          prompt,
        },
        {
          jobId: video.id,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
          removeOnComplete: 100,
          removeOnFail: 500,
        },
      );

      return { video, job };
    } catch (error) {
      await this.prisma.video.updateMany({
        where: {
          id: video.id,
          status: 'PENDING',
        },
        data: {
          status: 'FAILED',
          processingEndedAt: new Date(),
        },
      });

      if (video.sourceFileId) {
        await this.subscriptionService.refundProcessingAllowance(video.id);
      }

      throw error;
    }
  }

  private async createVideoWithReservation(
    accountId: string,
    sourceKey: string,
    originalFileName: string,
    prompt: string,
    durationSeconds: number,
    fileSizeBytes: number,
  ) {
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
      throw new BadRequestException('Invalid video duration');
    }

    if (!Number.isSafeInteger(fileSizeBytes) || fileSizeBytes <= 0) {
      throw new BadRequestException('Invalid video file size');
    }

    const requestedSeconds = Math.ceil(durationSeconds);

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            await tx.$executeRaw`
              SELECT pg_advisory_xact_lock(
                hashtextextended(${sourceKey}, 0)
              )
            `;

            if (!(await this.storage.fileExists(sourceKey))) {
              throw new BadRequestException(
                'Uploaded video not found in storage',
              );
            }

            const now = new Date();

            const subscription = await tx.subscription.findUnique({
              where: { accountId },
              include: { plan: true },
            });

            const hasPaidAccess =
              (subscription?.status === 'ACTIVE' ||
                subscription?.status === 'CANCELED') &&
              subscription.currentPeriodEnd > now;

            const freePlan = hasPaidAccess
              ? null
              : await tx.subscriptionPlan.findUnique({
                  where: { code: 'FREE' },
                });

            const plan = hasPaidAccess ? subscription!.plan : freePlan;

            if (!plan) {
              throw new Error('Free subscription plan is not configured.');
            }

            const periodStart = hasPaidAccess
              ? subscription!.currentPeriodStart
              : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

            const periodEnd = hasPaidAccess
              ? subscription!.currentPeriodEnd
              : new Date(
                  Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
                );

            await tx.$executeRaw`
  SELECT pg_advisory_xact_lock(
    hashtextextended(
      ${`usage:${accountId}:${periodStart.toISOString()}`},
      0
    )
  )
`;

            const sourceFile = await tx.sourceFile.upsert({
              where: { sourceKey },
              create: {
                sourceKey,
                cacheStatus: 'PROCESSING',
              },
              update: {},
            });

            if (BigInt(fileSizeBytes) > plan.maxUploadBytes) {
              throw new BadRequestException(
                'Video exceeds your plan upload size limit',
              );
            }

            const video = await tx.video.create({
              data: {
                accountId,
                sourceFileId: sourceFile.id,
                sourceKey,
                originalFileName,
                prompt,
                status: 'PENDING',
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
              },
            });

            const consumptions = await tx.usageRecord.findMany({
              where: {
                accountId,
                sourceFileId: sourceFile.id,
                type: 'CONSUMPTION',
                billingPeriodStart: periodStart,
                billingPeriodEnd: periodEnd,
              },
              orderBy: { createdAt: 'desc' },
            });

            const refunds = await tx.usageRecord.findMany({
              where: {
                accountId,
                sourceFileId: sourceFile.id,
                type: 'REFUND',
                billingPeriodStart: periodStart,
                billingPeriodEnd: periodEnd,
              },
              select: {
                chargeAttemptId: true,
                videoId: true,
              },
            });

            // Legacy records without chargeAttemptId use their owner videoId.
            const refundedAttempts = new Set(
              refunds
                .map((refund) => refund.chargeAttemptId ?? refund.videoId)
                .filter((id): id is string => Boolean(id)),
            );

            const activeConsumption = consumptions.find((consumption) => {
              const attemptId =
                consumption.chargeAttemptId ?? consumption.videoId;

              return attemptId && !refundedAttempts.has(attemptId);
            });

            if (!activeConsumption) {
              const usageRecords = await tx.usageRecord.findMany({
                where: {
                  accountId,
                  billingPeriodStart: periodStart,
                  billingPeriodEnd: periodEnd,
                },
                select: {
                  type: true,
                  processingSeconds: true,
                },
              });

              const consumedSeconds = usageRecords.reduce((total, record) => {
                if (record.type === 'REFUND') {
                  return total - record.processingSeconds;
                }

                return total + record.processingSeconds;
              }, 0);

              const remainingSeconds = Math.max(
                0,
                plan.monthlyProcessingSeconds - consumedSeconds,
              );

              if (requestedSeconds > remainingSeconds) {
                throw new BadRequestException(
                  'Insufficient processing allowance for this video',
                );
              }

              await tx.usageRecord.create({
                data: {
                  accountId,
                  videoId: video.id,
                  sourceFileId: sourceFile.id,
                  chargeAttemptId: video.id,
                  monthlyLimitSeconds: plan.monthlyProcessingSeconds,
                  type: 'CONSUMPTION',
                  processingSeconds: requestedSeconds,
                  billingPeriodStart: periodStart,
                  billingPeriodEnd: periodEnd,
                  idempotencyKey:
                    `source:${sourceFile.id}:period:${periodStart.toISOString()}:` +
                    `attempt:${video.id}`,
                },
              });
            }

            return video;
          },
          {
            isolationLevel: 'Serializable',
          },
        );
      } catch (error) {
        const errorCode = (error as { code?: string }).code;

        if (errorCode !== 'P2034' || attempt === 3) {
          throw error;
        }
      }
    }

    throw new Error('Unable to reserve processing allowance.');
  }

  async getVideoById(videoId: string, accountId: string) {
    const video = await this.prisma.video.findFirst({
      where: {
        id: videoId,
        accountId,
      },
      include: {
        clips: true,
        sourceFile: {
          select: {
            duration: true,
          },
        },
      },
    });

    if (!video) {
      throw new NotFoundException('Video not found');
    }

    const job = await this.videoQueue.getJob(videoId);

    const processing = job
      ? {
          queueState: await job.getState(),
          attemptsMade: job.attemptsMade,
          maxAttempts: job.opts.attempts ?? 1,
        }
      : null;

    const clips = await Promise.all(
      video.clips.map(async (clip) => ({
        ...clip,
        url:
          clip.status === 'READY'
            ? await this.storage.createPresignedDownloadUrl(clip.storageKey)
            : null,
        previewUrl:
          clip.status === 'READY'
            ? await this.storage.createPresignedPreviewUrl(clip.storageKey)
            : null,
      })),
    );

    return {
      ...video,
      durationSeconds: video.sourceFile?.duration ?? null,
      sourceVideoUrl: await this.storage.createPresignedPreviewUrl(
        video.sourceKey,
      ),
      processing,
      clips,
    };
  }

  async checkAllowance(
    accountId: string,
    durationSeconds: number,
    fileSizeBytes: number,
  ) {
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
      throw new BadRequestException('Invalid video duration');
    }

    if (!Number.isSafeInteger(fileSizeBytes) || fileSizeBytes <= 0) {
      throw new BadRequestException('Invalid video file size');
    }

    const subscription =
      await this.subscriptionService.getAccountSubscription(accountId);

    const requestedSeconds = Math.ceil(durationSeconds);
    const remainingSeconds = subscription.usage.remainingSeconds;
    const maxUploadBytes = subscription.plan.maxUploadBytes;

    const durationAllowed = requestedSeconds <= remainingSeconds;
    const fileSizeAllowed = fileSizeBytes <= maxUploadBytes;

    return {
      allowed: durationAllowed && fileSizeAllowed,
      requestedSeconds,
      remainingSeconds,
      fileSizeBytes,
      maxUploadBytes,
      plan: subscription.plan.code,
      checks: {
        durationAllowed,
        fileSizeAllowed,
      },
      message: !fileSizeAllowed
        ? 'Video exceeds your plan upload size limit'
        : !durationAllowed
          ? 'Insufficient processing allowance for this video'
          : 'Video meets your plan upload requirements',
    };
  }

  async createUploadUrl(
    accountId: string,
    fileName: string,
    contentType: string,
    durationSeconds: number,
    fileSizeBytes: number,
  ) {
    if (!fileName || !contentType) {
      throw new BadRequestException('File name and content type are required');
    }

    if (!contentType.startsWith('video/')) {
      throw new BadRequestException('Only video files are allowed');
    }

    const extension = extname(fileName).toLowerCase();

    const allowedExtensions = ['.mp4', '.mov', '.webm', '.mkv', '.m4v', '.avi'];

    if (!allowedExtensions.includes(extension)) {
      throw new BadRequestException('Unsupported video file format');
    }

    const allowance = await this.checkAllowance(
      accountId,
      durationSeconds,
      fileSizeBytes,
    );

    if (!allowance.allowed) {
      throw new BadRequestException(allowance.message);
    }

    const key = `uploads/${accountId}/${randomUUID()}${extension}`;

    const uploadUrl = await this.storage.createPresignedUploadUrl(
      key,
      contentType,
    );

    return {
      uploadUrl,
      key,
      expiresIn: 3600,
    };
  }

  async getCurrentVideo(accountId: string) {
    const video = await this.prisma.video.findFirst({
      where: {
        accountId,
        deletedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
      },
    });

    if (!video) {
      return null;
    }

    return this.getVideoById(video.id, accountId);
  }
}
