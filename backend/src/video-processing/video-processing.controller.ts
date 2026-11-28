import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';

import { VideoProcessingService } from './video-processing.service.js';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';

@Controller('video-processing')
@UseGuards(AuthGuard)
export class VideoProcessingController {
  constructor(
    private readonly videoProcessingService: VideoProcessingService,
  ) {}

  @Post()
  async createJob(
    @Body('sourceKey') sourceKey: string,
    @Body('prompt') prompt: string,
    @Req() request: AuthenticatedRequest,
  ) {
    const result = await this.videoProcessingService.addJob(
      request.user!.id,
      sourceKey,
      prompt,
    );

    return {
      message: 'Video processing job added successfully',
      videoId: result.video.id,
      status: result.video.status,
      jobId: result.job.id,
    };
  }

  @Get(':videoId')
  async getVideo(
    @Param('videoId') videoId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.videoProcessingService.getVideoById(videoId, request.user!.id);
  }

  @Post('upload-url')
  async createUploadUrl(
    @Body('fileName') fileName: string,
    @Body('contentType') contentType: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.videoProcessingService.createUploadUrl(
      request.user!.id,
      fileName,
      contentType,
    );
  }
}
