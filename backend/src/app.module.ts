import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';

import { DatabaseModule } from './database/database.module.js';
import { VideoProcessingModule } from './video-processing/video-processing.module.js';
import { StorageModule } from './storage/storage.module.js';
import { DeepgramModule } from './deepgram/deepgram.module.js';
import { AuthModule } from './auth/auth.module.js';
import { SubscriptionModule } from './subscription/subscription.module.js';
import { SupportModule } from './support/support.module.js';
import { validateEnvironment } from './config/env.validation.js';
import { HealthController } from './health.controller.js';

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

    DatabaseModule,
    VideoProcessingModule,
    StorageModule,
    DeepgramModule,
    AuthModule,
    SubscriptionModule,
    SupportModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
