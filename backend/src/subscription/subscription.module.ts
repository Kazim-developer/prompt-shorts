import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';

import { AuthModule } from '../auth/auth.module.js';
import { SubscriptionController } from './subscription.controller.js';
import { SubscriptionService } from './subscription.service.js';
import { PaddleService } from './paddle/paddle.service.js';
import { PaddleWebhookController } from './paddle/paddle-webhook.controller.js';
import { PaddleWebhookProcessor } from '../workers/processors/paddle-webhook.processor.js';

@Module({
  imports: [
    AuthModule,
    BullModule.registerQueue({
      name: 'paddle-webhooks',
    }),
  ],
  controllers: [SubscriptionController, PaddleWebhookController],
  providers: [SubscriptionService, PaddleService, PaddleWebhookProcessor],
  exports: [SubscriptionService, PaddleService],
})
export class SubscriptionModule {}
