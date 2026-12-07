import {
  Controller,
  Post,
  Req,
  Headers,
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

import { PaddleService } from './paddle.service.js';
import { PrismaService } from '../../database/prisma.service.js';

import { MAX_WEBHOOK_ATTEMPTS } from './paddle-webhook.constants.js';

@Controller('webhooks/paddle')
export class PaddleWebhookController {
  private readonly logger = new Logger(PaddleWebhookController.name);

  constructor(
    private readonly paddleService: PaddleService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    @InjectQueue('paddle-webhooks')
    private readonly webhookQueue: Queue,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers('paddle-signature') signature: string,
  ) {
    if (!signature || !request.rawBody) {
      throw new UnauthorizedException('Invalid webhook request.');
    }

    const webhookSecret = this.configService.getOrThrow<string>(
      'PADDLE_WEBHOOK_SECRET',
    );

    let event;

    try {
      event = await this.paddleService.client.webhooks.unmarshal(
        request.rawBody.toString('utf8'),
        webhookSecret,
        signature,
      );
    } catch (error) {
      this.logger.error(
        'Paddle webhook verification failed',
        error instanceof Error ? error.stack : String(error),
      );
      throw new UnauthorizedException('Invalid webhook signature.');
    }

    try {
      await this.prisma.webhookEvent.create({
        data: {
          eventId: event.eventId,
          eventType: event.eventType,
          payload: JSON.parse(request.rawBody.toString('utf8')),
          occurredAt: new Date(event.occurredAt),
          status: 'PENDING',
        },
      });

      await this.enqueueWebhook(event.eventId);

      this.logger.log('Paddle webhook recorded', {
        eventId: event.eventId,
        eventType: event.eventType,
      });

      return { received: true, duplicate: false };
    } catch (error) {
      const errorCode = (error as { code?: string }).code;

      if (errorCode === 'P2002') {
        this.logger.warn('Duplicate Paddle webhook received', {
          eventId: event.eventId,
          eventType: event.eventType,
        });

        await this.enqueueWebhook(event.eventId);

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
