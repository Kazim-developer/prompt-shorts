import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class PolarWebhookRecoveryScheduler implements OnModuleInit {
  private readonly logger = new Logger(PolarWebhookRecoveryScheduler.name);

  constructor(
    @InjectQueue('polar-webhooks')
    private readonly webhookQueue: Queue,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.webhookQueue.upsertJobScheduler(
      'recover-polar-webhooks-every-5-minutes',
      {
        every: 5 * 60 * 1000,
      },
      {
        name: 'recover-polar-webhooks',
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

    this.logger.log('Polar webhook recovery scheduled every 5 minutes.');
  }
}
