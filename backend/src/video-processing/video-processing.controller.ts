import { Controller, Post, Body } from '@nestjs/common';
import { VideoProcessingService } from './video-processing.service.js';

@Controller('video-processing')
export class VideoProcessingController {
  constructor(
    private readonly videoProcessingService: VideoProcessingService,
  ) {}

  @Post('test')
  async testQueue(@Body('videoId') videoId: string) {
    const job = await this.videoProcessingService.addJob(videoId);

    return {
      message: 'Job added successfully',
      jobId: job.id,
    };
  }
}
