import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class SubscriptionService {
  constructor(private readonly prisma: PrismaService) {}

  async getPlans() {
    return this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        monthlyPriceCents: true,
        currency: true,
        monthlyProcessingSeconds: true,
      },
      orderBy: {
        monthlyPriceCents: 'asc',
      },
    });
  }

  async getAccountSubscription(accountId: string) {
    const now = new Date();

    const subscription = await this.prisma.subscription.findUnique({
      where: { accountId },
      include: { plan: true },
    });

    const hasPaidAccess =
      (subscription?.status === 'ACTIVE' ||
        subscription?.status === 'CANCELED') &&
      subscription.currentPeriodEnd > now;

    const freePlan = hasPaidAccess
      ? null
      : await this.prisma.subscriptionPlan.findUnique({
          where: { code: 'FREE' },
        });

    const plan = hasPaidAccess ? subscription.plan : freePlan;

    if (!plan) {
      throw new Error('Free subscription plan is not configured.');
    }

    // Free accounts use calendar-month billing periods in UTC.
    const periodStart = hasPaidAccess
      ? subscription.currentPeriodStart
      : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

    const periodEnd = hasPaidAccess
      ? subscription.currentPeriodEnd
      : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

    const usageRecords = await this.prisma.usageRecord.findMany({
      where: {
        accountId,
        billingPeriodStart: periodStart,
        billingPeriodEnd: periodEnd,
      },
      select: {
        type: true,
        processingSeconds: true,
      },
    });

    const consumedSeconds = usageRecords.reduce((total, record) => {
      if (record.type === 'CONSUMPTION') {
        return total + record.processingSeconds;
      }

      if (record.type === 'REFUND') {
        return total - record.processingSeconds;
      }

      // ADJUSTMENT uses a signed processingSeconds value:
      // positive adds usage; negative restores allowance.
      return total + record.processingSeconds;
    }, 0);

    const remainingSeconds = Math.max(
      0,
      plan.monthlyProcessingSeconds - consumedSeconds,
    );

    return {
      plan: {
        code: plan.code,
        name: plan.name,
        monthlyPriceCents: plan.monthlyPriceCents,
        currency: plan.currency,
        monthlyProcessingSeconds: plan.monthlyProcessingSeconds,
        maxUploadBytes: Number(plan.maxUploadBytes),
      },
      subscription: hasPaidAccess
        ? {
            status: subscription.status,
            currentPeriodStart: subscription.currentPeriodStart,
            currentPeriodEnd: subscription.currentPeriodEnd,
            cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
          }
        : null,
      usage: {
        billingPeriodStart: periodStart,
        billingPeriodEnd: periodEnd,
        consumedSeconds,
        remainingSeconds,
      },
    };
  }

  async refundProcessingAllowance(videoId: string) {
    return this.prisma.$transaction(async (tx) => {
      // Find the original processing consumption.
      const consumption = await tx.usageRecord.findFirst({
        where: {
          videoId,
          type: 'CONSUMPTION',
        },
      });

      if (!consumption) {
        throw new Error(
          `Processing consumption record not found for video: ${videoId}`,
        );
      }

      // Avoid creating duplicate refunds.
      const existingRefund = await tx.usageRecord.findUnique({
        where: {
          idempotencyKey: `video:${videoId}:refund`,
        },
      });

      if (existingRefund) {
        return existingRefund;
      }

      // Restore the exact amount in the original billing period.
      return tx.usageRecord.create({
        data: {
          accountId: consumption.accountId,
          videoId: consumption.videoId,
          type: 'REFUND',
          processingSeconds: consumption.processingSeconds,
          reason: 'System-caused processing failure',
          billingPeriodStart: consumption.billingPeriodStart,
          billingPeriodEnd: consumption.billingPeriodEnd,
          idempotencyKey: `video:${videoId}:refund`,
        },
      });
    });
  }
}
