import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class PaddleWebhookRecoveryScheduler implements OnModuleInit {
  constructor(
    @InjectQueue('paddle-webhooks')
    private readonly webhookQueue: Queue,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.webhookQueue.upsertJobScheduler(
      'recover-paddle-webhooks-every-5-minutes',
      {
        every: 5 * 60 * 1000,
      },
      {
        name: 'recover-paddle-webhooks',
        data: {},
        opts: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
          removeOnComplete: 100,
          removeOnFail: 100,
        },
      },
    );

    console.log('Paddle webhook recovery scheduled every 5 minutes.');
  }
}
