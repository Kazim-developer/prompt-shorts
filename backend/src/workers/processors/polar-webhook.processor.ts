import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';

import { PrismaService } from '../../database/prisma.service.js';
import { SubscriptionService } from '../../subscription/subscription.service.js';

import { MAX_WEBHOOK_ATTEMPTS } from '../../subscription/polar/polar-webhook.constants.js';
import { Logger } from '@nestjs/common';

interface PolarSubscriptionPayload {
  id: string;
  status: string;
  customer_id: string;
  created_at: string;
  product_id: string;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  canceled_at: string | null;
  pending_update?: {
    product_id: string | null;
    applies_at: string;
  } | null;
  customer: {
    id: string;
    external_id?: string | null;
  };
}

@Processor('polar-webhooks', {
  concurrency: 5,
})
export class PolarWebhookProcessor extends WorkerHost {
  private readonly logger = new Logger(PolarWebhookProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptionService: SubscriptionService,
    @InjectQueue('polar-webhooks')
    private readonly webhookQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<{ eventId?: string }>): Promise<void> {
    if (job.name === 'recover-polar-webhooks') {
      await this.recoverWebhooks();
      return;
    }

    if (job.name !== 'process-webhook' || !job.data.eventId) {
      throw new Error(`Unknown or invalid webhook job: ${job.name}`);
    }

    const event = await this.prisma.webhookEvent.findUnique({
      where: {
        eventId: job.data.eventId,
      },
    });

    if (!event) {
      throw new Error(`Webhook event not found: ${job.data.eventId}`);
    }

    if (event.status === 'PROCESSED') {
      this.logger.log(`Webhook already processed: ${event.eventId}`);
      return;
    }

    const processingStartedAt = new Date();

    const claimed = await this.prisma.webhookEvent.updateMany({
      where: {
        eventId: event.eventId,
        status: {
          in: ['PENDING', 'FAILED'],
        },
        attempts: {
          lt: MAX_WEBHOOK_ATTEMPTS,
        },
      },
      data: {
        status: 'PROCESSING',
        attempts: {
          increment: 1,
        },
        processingStartedAt,
        processingError: null,
      },
    });

    if (claimed.count === 0) {
      this.logger.log('Webhook is already being processed:', event.eventId);
      return;
    }

    this.logger.log('Processing Polar webhook:', {
      eventId: event.eventId,
      eventType: event.eventType,
      attempt: job.attemptsMade + 1,
    });

    try {
      if (!event.payload || typeof event.payload !== 'object') {
        throw new Error('Webhook payload is missing or invalid.');
      }

      const payload = event.payload as {
        data?: unknown;
      };

      if (
        !payload.data ||
        typeof payload.data !== 'object' ||
        Array.isArray(payload.data)
      ) {
        throw new Error('Webhook payload does not contain valid event data.');
      }

      switch (event.eventType) {
        case 'subscription.created':
        case 'subscription.updated':
        case 'subscription.active':
        case 'subscription.canceled':
        case 'subscription.uncanceled':
        case 'subscription.revoked':
        case 'subscription.past_due': {
          await this.subscriptionService.provisionPolarSubscription(
            payload.data as PolarSubscriptionPayload,
            event.occurredAt,
          );
          break;
        }

        case 'order.created':
        case 'order.updated':
        case 'order.paid':
        case 'order.refunded':
        case 'checkout.created':
        case 'checkout.updated':
        case 'checkout.expired':
        case 'customer.created':
        case 'customer.updated':
        case 'customer.deleted':
        case 'customer.state_changed': {
          this.logger.log('Polar event acknowledged:', {
            eventId: event.eventId,
            eventType: event.eventType,
          });
          break;
        }

        default:
          throw new Error(
            `Unsupported Polar webhook event: ${event.eventType}`,
          );
      }

      const completed = await this.prisma.webhookEvent.updateMany({
        where: {
          eventId: event.eventId,
          status: 'PROCESSING',
          processingStartedAt,
        },
        data: {
          status: 'PROCESSED',
          processedAt: new Date(),
          processingStartedAt: null,
          processingError: null,
        },
      });

      if (completed.count === 0) {
        this.logger.warn(
          'Webhook processing claim was lost before completion:',
          event.eventId,
        );
        return;
      }

      this.logger.log('Polar webhook processed successfully:', event.eventId);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unknown webhook processing error';

      await this.prisma.webhookEvent.updateMany({
        where: {
          eventId: event.eventId,
          status: 'PROCESSING',
          processingStartedAt,
        },
        data: {
          status: 'FAILED',
          processingStartedAt: null,
          processingError: message.slice(0, 2000),
        },
      });

      this.logger.error(
        `Polar webhook processing failed | eventId=${event.eventId} | eventType=${event.eventType} | error=${message}`,
      );

      throw error;
    }
  }

  private async recoverWebhooks(): Promise<void> {
    const staleThreshold = new Date(Date.now() - 10 * 60 * 1000);

    // Permanently fail events that exhausted their retry budget.
    await this.prisma.webhookEvent.updateMany({
      where: {
        OR: [
          {
            status: 'PENDING',
            attempts: { gte: MAX_WEBHOOK_ATTEMPTS },
          },
          {
            status: 'FAILED',
            attempts: { gte: MAX_WEBHOOK_ATTEMPTS },
          },
          {
            status: 'PROCESSING',
            processingStartedAt: { lt: staleThreshold },
            attempts: { gte: MAX_WEBHOOK_ATTEMPTS },
          },
        ],
      },
      data: {
        status: 'FAILED',
        processingStartedAt: null,
        processingError: 'Maximum webhook processing attempts exhausted.',
      },
    });

    const events = await this.prisma.webhookEvent.findMany({
      where: {
        OR: [
          {
            status: 'PENDING',
            attempts: { lt: MAX_WEBHOOK_ATTEMPTS },
          },
          {
            status: 'PROCESSING',
            processingStartedAt: { lt: staleThreshold },
            attempts: { lt: MAX_WEBHOOK_ATTEMPTS },
          },
          {
            status: 'FAILED',
            attempts: { lt: MAX_WEBHOOK_ATTEMPTS },
          },
        ],
      },
      select: {
        eventId: true,
        attempts: true,
      },
      take: 100,
      orderBy: {
        createdAt: 'asc',
      },
    });

    let recovered = 0;

    for (const event of events) {
      const existingJob = await this.webhookQueue.getJob(event.eventId);

      if (existingJob) {
        const state = await existingJob.getState();

        if (
          state === 'waiting' ||
          state === 'active' ||
          state === 'delayed' ||
          state === 'prioritized' ||
          state === 'waiting-children'
        ) {
          continue;
        }

        await existingJob.remove();
      }

      const reset = await this.prisma.webhookEvent.updateMany({
        where: {
          eventId: event.eventId,
          attempts: event.attempts,
          OR: [
            {
              status: 'PENDING',
              attempts: { lt: MAX_WEBHOOK_ATTEMPTS },
            },
            {
              status: 'PROCESSING',
              processingStartedAt: { lt: staleThreshold },
              attempts: { lt: MAX_WEBHOOK_ATTEMPTS },
            },
            {
              status: 'FAILED',
              attempts: { lt: MAX_WEBHOOK_ATTEMPTS },
            },
          ],
        },
        data: {
          status: 'PENDING',
          processingStartedAt: null,
          processingError: null,
        },
      });

      if (reset.count === 0) {
        continue;
      }

      const remainingAttempts = MAX_WEBHOOK_ATTEMPTS - event.attempts;

      await this.webhookQueue.add(
        'process-webhook',
        {
          eventId: event.eventId,
        },
        {
          jobId: event.eventId,
          attempts: remainingAttempts,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
        },
      );

      recovered++;
    }

    this.logger.log('Polar webhook recovery completed:', {
      checked: events.length,
      recovered,
    });
  }
}
