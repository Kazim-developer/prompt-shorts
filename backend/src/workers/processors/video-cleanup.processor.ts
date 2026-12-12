import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { VideoCleanupService } from '../../video-cleanup/video-cleanup.service.js';
import { Logger } from '@nestjs/common';

@Processor('video-cleanup', { concurrency: 1 })
export class VideoCleanupProcessor extends WorkerHost {
  private readonly logger = new Logger(VideoCleanupProcessor.name);

  constructor(private readonly videoCleanupService: VideoCleanupService) {
    super();
  }

  async process(job: Job): Promise<void> {
    if (job.name !== 'cleanup-expired-videos') {
      throw new Error(`Unknown cleanup job: ${job.name}`);
    }

    await this.videoCleanupService.cleanupExpiredVideos();

    await this.videoCleanupService.cleanupOrphanedSourceCaches();

    await this.videoCleanupService.cleanupExpiredArtifactCaches();

    await this.videoCleanupService.cleanupOrphanedClipObjects();

    await this.videoCleanupService.cleanupExpiredAuthRecords();

    this.logger.log('Video cleanup completed.');
  }
}
