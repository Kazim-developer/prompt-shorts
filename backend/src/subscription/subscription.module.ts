import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';

import { AuthModule } from '../auth/auth.module.js';
import { SubscriptionController } from './subscription.controller.js';
import { SubscriptionService } from './subscription.service.js';
import { PolarService } from './polar/polar.service.js';
import { PolarWebhookController } from './polar/polar-webhook.controller.js';
import { PolarWebhookProcessor } from '../workers/processors/polar-webhook.processor.js';

@Module({
  imports: [
    AuthModule,
    BullModule.registerQueue({
      name: 'polar-webhooks',
    }),
  ],
  controllers: [SubscriptionController, PolarWebhookController],
  providers: [SubscriptionService, PolarService, PolarWebhookProcessor],
  exports: [SubscriptionService, PolarService],
})
export class SubscriptionModule {}
