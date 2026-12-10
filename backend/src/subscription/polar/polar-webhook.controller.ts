import {
  Controller,
  Post,
  Req,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { webhooks } from '@polar-sh/sdk/2026-10';

import { PrismaService } from '../../database/prisma.service.js';
import { MAX_WEBHOOK_ATTEMPTS } from './polar-webhook.constants.js';

@Controller('webhooks/polar')
export class PolarWebhookController {
  private readonly logger = new Logger(PolarWebhookController.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    @InjectQueue('polar-webhooks')
    private readonly webhookQueue: Queue,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async handleWebhook(@Req() request: RawBodyRequest<Request>) {
    const webhookId = request.headers['webhook-id'];
    const webhookTimestamp = request.headers['webhook-timestamp'];
    const webhookSignature = request.headers['webhook-signature'];

    if (
      typeof webhookId !== 'string' ||
      typeof webhookTimestamp !== 'string' ||
      typeof webhookSignature !== 'string' ||
      !request.rawBody
    ) {
      throw new UnauthorizedException('Invalid webhook request.');
    }

    const webhookSecret = this.configService.getOrThrow<string>(
      'POLAR_WEBHOOK_SECRET',
    );

    let event;

    try {
      event = await webhooks.validateEvent(
        request.rawBody,
        {
          'webhook-id': webhookId,
          'webhook-timestamp': webhookTimestamp,
          'webhook-signature': webhookSignature,
        },
        webhookSecret,
      );
    } catch (error) {
      this.logger.error(
        'Polar webhook verification failed',
        error instanceof Error ? error.stack : String(error),
      );
      throw new UnauthorizedException('Invalid webhook signature.');
    }

    try {
      await this.prisma.webhookEvent.create({
        data: {
          eventId: webhookId,
          eventType: event.type,
          payload: JSON.parse(request.rawBody.toString('utf8')),
          occurredAt: new Date(event.timestamp),
          status: 'PENDING',
        },
      });

      await this.enqueueWebhook(webhookId);

      this.logger.log('Polar webhook recorded', {
        eventId: webhookId,
        eventType: event.type,
      });

      return { received: true, duplicate: false };
    } catch (error) {
      const errorCode = (error as { code?: string }).code;

      if (errorCode === 'P2002') {
        this.logger.warn('Duplicate Polar webhook received', {
          eventId: webhookId,
          eventType: event.type,
        });

        await this.enqueueWebhook(webhookId);

        return { received: true, duplicate: true };
      }

      throw error;
    }
  }

  private async enqueueWebhook(eventId: string) {
    await this.webhookQueue.add(
      'process-webhook',
      { eventId },
      {
        jobId: eventId,
        attempts: MAX_WEBHOOK_ATTEMPTS,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      },
    );
  }
}
