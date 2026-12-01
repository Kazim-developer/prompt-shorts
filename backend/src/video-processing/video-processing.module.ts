import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { VideoProcessingService } from './video-processing.service.js';
import { VideoProcessingController } from './video-processing.controller.js';
import { StorageModule } from '../storage/storage.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { MediaModule } from '../media/media.module.js';
import { SubscriptionModule } from '../subscription/subscription.module.js';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'video-processing',
    }),
    StorageModule,
    AuthModule,
    MediaModule,
    SubscriptionModule,
  ],
  controllers: [VideoProcessingController],
  providers: [VideoProcessingService, AuthGuard],
  exports: [BullModule, VideoProcessingService],
})
export class VideoProcessingModule {}
