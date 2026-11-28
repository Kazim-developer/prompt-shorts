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

@Injectable()
export class VideoProcessingService {
  constructor(
    @InjectQueue('video-processing')
    private readonly videoQueue: Queue,
    private readonly prisma: PrismaService,
    private readonly storage: R2StorageService,
  ) {}

  async addJob(accountId: string, sourceKey: string, prompt: string) {
    if (!sourceKey.startsWith(`uploads/${accountId}/`)) {
      throw new BadRequestException('Invalid upload key');
    }

    if (!(await this.storage.fileExists(sourceKey))) {
      throw new BadRequestException('Uploaded video not found in storage');
    }

    const video = await this.prisma.video.create({
      data: {
        accountId,
        sourceKey,
        prompt,
        status: 'PENDING',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const job = await this.videoQueue.add(
      'process-video',
      {
        videoId: video.id,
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

    return {
      video,
      job,
    };
  }

  async getVideoById(videoId: string, accountId: string) {
    const video = await this.prisma.video.findFirst({
      where: {
        id: videoId,
        accountId,
      },
      include: {
        clips: true,
      },
    });

    if (!video) {
      throw new NotFoundException('Video not found');
    }

    const clips = await Promise.all(
      video.clips.map(async (clip) => ({
        ...clip,
        url: await this.storage.createPresignedDownloadUrl(clip.storageKey),
      })),
    );

    return {
      ...video,
      clips,
    };
  }

  async createUploadUrl(
    accountId: string,
    fileName: string,
    contentType: string,
  ) {
    if (!fileName || !contentType) {
      throw new BadRequestException('File name and content type are required');
    }

    if (!contentType.startsWith('video/')) {
      throw new BadRequestException('Only video files are allowed');
    }

    const extension = extname(fileName).toLowerCase();

    if (!/^\.[a-z0-9]{1,10}$/.test(extension)) {
      throw new BadRequestException('Invalid video file extension');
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
}
