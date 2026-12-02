import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { VideoCleanupService } from '../../video-cleanup/video-cleanup.service.js';

@Processor('video-cleanup', { concurrency: 1 })
export class VideoCleanupProcessor extends WorkerHost {
  constructor(private readonly videoCleanupService: VideoCleanupService) {
    super();
  }

  async process(job: Job): Promise<void> {
    if (job.name !== 'cleanup-expired-videos') {
      throw new Error(`Unknown cleanup job: ${job.name}`);
    }

    console.log('Starting expired video cleanup...');

    await this.videoCleanupService.cleanupExpiredVideos();

    await this.videoCleanupService.cleanupOrphanedClipObjects();

    await this.videoCleanupService.cleanupExpiredAuthRecords();

    console.log('Video cleanup completed.');
  }
}
