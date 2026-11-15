import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { VideoProcessingService } from './video-processing.service.js';

@Controller('video-processing')
export class VideoProcessingController {
  constructor(
    private readonly videoProcessingService: VideoProcessingService,
  ) {}

  @Post('test')
  async testQueue(
    @Body('sourceKey') sourceKey: string,
    @Body('prompt') prompt: string,
  ) {
    const result = await this.videoProcessingService.addJob(sourceKey, prompt);

    return {
      message: 'Video processing job added successfully',
      videoId: result.video.id,
      status: result.video.status,
      jobId: result.job.id,
    };
  }

  @Get(':videoId')
  async getVideo(@Param('videoId') videoId: string) {
    return this.videoProcessingService.getVideoById(videoId);
  }

  @Post('upload-url')
  async createUploadUrl(
    @Body('fileName') fileName: string,
    @Body('contentType') contentType: string,
  ) {
    return this.videoProcessingService.createUploadUrl(fileName, contentType);
  }
}
