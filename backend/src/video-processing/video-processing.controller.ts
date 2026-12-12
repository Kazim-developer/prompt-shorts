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

import { CreateVideoJobDto } from './dto/create-video-job.dto.js';
import { CheckAllowanceDto } from './dto/check-allowance.dto.js';
import { CreateUploadUrlDto } from './dto/create-upload-url.dto.js';

@Controller('video-processing')
@UseGuards(AuthGuard)
export class VideoProcessingController {
  constructor(
    private readonly videoProcessingService: VideoProcessingService,
  ) {}

  @Post()
  async createJob(
    @Body() dto: CreateVideoJobDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const result = await this.videoProcessingService.addJob(
      request.user!.id,
      dto.sourceKey,
      dto.originalFileName,
      dto.prompt,
      dto.durationSeconds,
    );

    return {
      message: 'Video processing job added successfully',
      videoId: result.video.id,
      status: result.video.status,
      jobId: result.job.id,
    };
  }

  @Get('current')
  async getCurrentVideo(@Req() request: AuthenticatedRequest) {
    return this.videoProcessingService.getCurrentVideo(request.user!.id);
  }

  @Get(':videoId')
  async getVideo(
    @Param('videoId') videoId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.videoProcessingService.getVideoById(videoId, request.user!.id);
  }

  @Post('check-allowance')
  async checkAllowance(
    @Body() dto: CheckAllowanceDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.videoProcessingService.checkAllowance(
      request.user!.id,
      dto.durationSeconds,
      dto.fileSizeBytes,
    );
  }

  @Post('upload-url')
  async createUploadUrl(
    @Body() dto: CreateUploadUrlDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.videoProcessingService.createUploadUrl(
      request.user!.id,
      dto.fileName,
      dto.contentType,
      dto.durationSeconds,
      dto.fileSizeBytes,
    );
  }
}
