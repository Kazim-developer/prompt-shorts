import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { VideoProcessingService } from './video-processing.service.js';
import { VideoProcessingController } from './video-processing.controller.js';
import { StorageModule } from '../storage/storage.module.js';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'video-processing',
    }),
    StorageModule,
  ],
  controllers: [VideoProcessingController],
  providers: [VideoProcessingService],
  exports: [BullModule, VideoProcessingService],
})
export class VideoProcessingModule {}
