import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';

import { VideoProcessingProcessor } from './processors/video-processing.processor.js';
import { VideoCleanupProcessor } from './processors/video-cleanup.processor.js';
import { PolarWebhookProcessor } from './processors/polar-webhook.processor.js';
import { EmailProcessor } from './processors/email.processor.js';

import { VideoCleanupScheduler } from './schedulers/video-cleanup.scheduler.js';
import { PolarWebhookRecoveryScheduler } from './schedulers/polar-webhook-recovery.scheduler.js';

import { StorageModule } from '../storage/storage.module.js';
import { MediaModule } from '../media/media.module.js';
import { OpenAIModule } from '../openai/openai.module.js';
import { ClipSelectionModule } from '../clip-selection/clip-selection.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { DeepgramModule } from '../deepgram/deepgram.module.js';
import { VideoCleanupService } from '../video-cleanup/video-cleanup.service.js';
import { EmailModule } from '../email/email.module.js';
import { SubscriptionModule } from '../subscription/subscription.module.js';
import { validateEnvironment } from '../config/env.validation.js';
import { ClipUploadProcessor } from './processors/clip-upload.processor.js';
import { SourceCacheModule } from '../source-cache/source-cache.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnvironment,
    }),

    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redisUrl = new URL(configService.getOrThrow<string>('REDIS_URL'));

        return {
          connection: {
            host: redisUrl.hostname,
            port: Number(redisUrl.port || 6379),
            username: redisUrl.username
              ? decodeURIComponent(redisUrl.username)
              : undefined,
            password: redisUrl.password
              ? decodeURIComponent(redisUrl.password)
              : undefined,
            db: Number(redisUrl.pathname.slice(1) || 0),
            ...(redisUrl.protocol === 'rediss:' ? { tls: {} } : {}),
          },
        };
      },
    }),

    BullModule.registerQueue({ name: 'video-processing' }),
    BullModule.registerQueue({ name: 'clip-uploads' }),
    BullModule.registerQueue({ name: 'video-cleanup' }),
    BullModule.registerQueue({ name: 'polar-webhooks' }),
    BullModule.registerQueue({ name: 'email' }),

    StorageModule,
    MediaModule,
    OpenAIModule,
    ClipSelectionModule,
    DatabaseModule,
    DeepgramModule,
    SubscriptionModule,
    EmailModule,
    SourceCacheModule,
  ],
  providers: [
    VideoProcessingProcessor,
    VideoCleanupProcessor,
    PolarWebhookProcessor,
    EmailProcessor,
    ClipUploadProcessor,
    VideoCleanupScheduler,
    PolarWebhookRecoveryScheduler,
    VideoCleanupService,
  ],
})
export class WorkerModule {}
