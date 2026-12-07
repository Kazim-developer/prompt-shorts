import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class VideoCleanupScheduler implements OnModuleInit {
  private readonly logger = new Logger(VideoCleanupScheduler.name);

  constructor(
    @InjectQueue('video-cleanup')
    private readonly cleanupQueue: Queue,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.cleanupQueue.upsertJobScheduler(
      'cleanup-expired-videos-every-15-minutes',
      {
        every: 15 * 60 * 1000,
      },
      {
        name: 'cleanup-expired-videos',
        data: {},
      },
    );

    this.logger.log('Video cleanup scheduled to run every 15 minutes.');
  }
}
