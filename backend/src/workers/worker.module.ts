import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { VideoProcessingProcessor } from './video-processing.processor.js';
import { StorageModule } from '../storage/storage.module.js';
import { MediaModule } from '../media/media.module.js';
import { OpenAIModule } from '../openai/openai.module.js';
import { ClipSelectionModule } from '../clip-selection/clip-selection.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { DeepgramModule } from '../deepgram/deepgram.module.js';
import { VideoCleanupService } from '../video-cleanup/video-cleanup.service.js';
import { VideoCleanupProcessor } from '../video-cleanup/video-cleanup.processor.js';
import { VideoCleanupScheduler } from '../video-cleanup/video-cleanup.scheduler.js';
import { EmailProcessor } from '../email/email.processor.js';
import { EmailModule } from '../email/email.module.js';
import { SubscriptionModule } from '../subscription/subscription.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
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
    BullModule.registerQueue({
      name: 'video-processing',
    }),
    BullModule.registerQueue({
      name: 'video-cleanup',
    }),
    StorageModule,
    MediaModule,
    OpenAIModule,
    ClipSelectionModule,
    DatabaseModule,
    DeepgramModule,
    SubscriptionModule,
    EmailModule,
  ],
  providers: [
    VideoProcessingProcessor,
    VideoCleanupService,
    VideoCleanupProcessor,
    VideoCleanupScheduler,
    EmailProcessor,
  ],
})
export class WorkerModule {}
