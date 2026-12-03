import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { PaddleService } from './paddle/paddle.service.js';

@Injectable()
export class SubscriptionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paddleService: PaddleService,
  ) {}

  async getPlans() {
    const plans = await this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        monthlyPriceCents: true,
        currency: true,
        monthlyProcessingSeconds: true,
        maxUploadBytes: true,
      },
      orderBy: {
        monthlyPriceCents: 'asc',
      },
    });

    return plans.map((plan) => ({
      ...plan,
      maxUploadBytes: Number(plan.maxUploadBytes),
    }));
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

  async provisionPaddleSubscription(
    data: {
      id: string;
      status: string;
      customer_id: string;
      created_at: string;
      custom_data: {
        accountId?: string;
      } | null;
      current_billing_period: {
        starts_at: string;
        ends_at: string;
      } | null;
      items: {
        price: {
          id: string;
        };
      }[];
      scheduled_change: {
        action: string;
      } | null;
      canceled_at: string | null;
    },
    eventOccurredAt: Date,
  ) {
    // 1. Validate event identity and account association.
    const accountId = data.custom_data?.accountId;

    if (!accountId || !data.id || !data.customer_id) {
      throw new Error(
        'Paddle subscription is missing required account or subscription identifiers.',
      );
    }

    if (
      !(eventOccurredAt instanceof Date) ||
      !Number.isFinite(eventOccurredAt.getTime())
    ) {
      throw new Error('Invalid Paddle event timestamp.');
    }

    const paddleCreatedAt = new Date(data.created_at);

    if (!Number.isFinite(paddleCreatedAt.getTime())) {
      throw new Error('Invalid Paddle subscription creation timestamp.');
    }

    // 2. This product supports exactly one subscription price per plan.
    if (data.items.length !== 1 || !data.items[0]?.price?.id) {
      throw new Error(
        'Paddle subscription must contain exactly one configured plan price.',
      );
    }

    const priceId = data.items[0].price.id;

    // 3. Map supported Paddle statuses. No trial access is permitted.
    const statusMap = {
      active: 'ACTIVE',
      past_due: 'PAST_DUE',
      paused: 'PAUSED',
      canceled: 'CANCELED',
    } as const;

    const status = statusMap[data.status as keyof typeof statusMap];

    if (!status) {
      throw new Error(`Unsupported Paddle subscription status: ${data.status}`);
    }

    // 4. Validate billing period.
    let currentPeriodStart: Date | undefined;
    let currentPeriodEnd: Date | undefined;

    if (data.current_billing_period) {
      currentPeriodStart = new Date(data.current_billing_period.starts_at);

      currentPeriodEnd = new Date(data.current_billing_period.ends_at);

      if (
        !Number.isFinite(currentPeriodStart.getTime()) ||
        !Number.isFinite(currentPeriodEnd.getTime()) ||
        currentPeriodEnd <= currentPeriodStart
      ) {
        throw new Error('Invalid Paddle subscription billing period.');
      }
    }

    const canceledAt = data.canceled_at ? new Date(data.canceled_at) : null;

    if (canceledAt && !Number.isFinite(canceledAt.getTime())) {
      throw new Error('Invalid Paddle cancellation timestamp.');
    }

    // 5. Validate and update atomically.
    return this.prisma.$transaction(
      async (tx) => {
        const [account, plan, existing, customerAccount] = await Promise.all([
          tx.account.findUnique({
            where: { id: accountId },
            select: {
              id: true,
              paddleCustomerId: true,
            },
          }),

          tx.subscriptionPlan.findFirst({
            where: {
              paddlePriceId: priceId,
              isActive: true,
              code: {
                in: ['STARTER', 'PRO'],
              },
            },
          }),

          tx.subscription.findUnique({
            where: { accountId },
          }),

          tx.account.findUnique({
            where: {
              paddleCustomerId: data.customer_id,
            },
            select: {
              id: true,
            },
          }),
        ]);

        if (!account) {
          throw new Error(`PromptShorts account not found: ${accountId}`);
        }

        if (
          account.paddleCustomerId &&
          account.paddleCustomerId !== data.customer_id
        ) {
          throw new Error(
            'PromptShorts account is already associated with a different Paddle customer. Manual reconciliation is required.',
          );
        }

        if (customerAccount && customerAccount.id !== accountId) {
          throw new Error(
            'Paddle customer is already associated with another PromptShorts account.',
          );
        }

        if (!plan) {
          throw new Error(
            `No active PromptShorts plan matches Paddle price: ${priceId}`,
          );
        }

        // 6. Do not allow an older Paddle subscription to replace a newer one.
        if (existing && existing.paddleSubscriptionId !== data.id) {
          if (!existing.paddleSubscriptionCreatedAt) {
            throw new Error(
              'Existing Paddle subscription has no creation timestamp. Manual reconciliation is required before replacing it.',
            );
          }

          if (paddleCreatedAt <= existing.paddleSubscriptionCreatedAt) {
            return {
              applied: false,
              reason: 'STALE_SUBSCRIPTION',
            };
          }
        }

        // 7. For the same subscription, reject duplicate or older events.
        if (
          existing?.paddleSubscriptionId === data.id &&
          existing.lastPaddleEventOccurredAt &&
          eventOccurredAt <= existing.lastPaddleEventOccurredAt
        ) {
          return {
            applied: false,
            reason: 'STALE_EVENT',
          };
        }

        // 8. Paused subscriptions may not have a current billing period.
        // Preserve their previously recorded period if this is the same subscription.
        if (!currentPeriodStart || !currentPeriodEnd) {
          if (!existing || existing.paddleSubscriptionId !== data.id) {
            throw new Error(
              'Cannot provision a new subscription without a billing period.',
            );
          }

          currentPeriodStart = existing.currentPeriodStart;
          currentPeriodEnd = existing.currentPeriodEnd;
        }

        if (!account.paddleCustomerId) {
          await tx.account.update({
            where: {
              id: accountId,
            },
            data: {
              paddleCustomerId: data.customer_id,
            },
          });
        }

        const subscriptionData = {
          planId: plan.id,
          paddleSubscriptionId: data.id,
          paddleCustomerId: data.customer_id,
          paddleSubscriptionCreatedAt: paddleCreatedAt,
          lastPaddleEventOccurredAt: eventOccurredAt,
          status,
          currentPeriodStart,
          currentPeriodEnd,
          cancelAtPeriodEnd: data.scheduled_change?.action === 'cancel',
          canceledAt,
        };

        if (existing) {
          return tx.subscription.update({
            where: { accountId },
            data: subscriptionData,
          });
        }

        return tx.subscription.create({
          data: {
            accountId,
            ...subscriptionData,
          },
        });
      },
      {
        isolationLevel: 'Serializable',
      },
    );
  }

  async upgradeSubscription(accountId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { accountId },
      include: {
        plan: true,
      },
    });

    if (!subscription) {
      throw new NotFoundException('No paid subscription found.');
    }

    if (subscription.status !== 'ACTIVE') {
      throw new ConflictException('Only active subscriptions can be upgraded.');
    }

    if (subscription.plan.code !== 'STARTER') {
      throw new ConflictException(
        'Only Starter subscriptions can be upgraded to Pro.',
      );
    }

    const proPlan = await this.prisma.subscriptionPlan.findUnique({
      where: { code: 'PRO' },
    });

    if (!proPlan?.isActive || !proPlan.paddlePriceId) {
      throw new NotFoundException(
        'Pro subscription plan is not configured correctly.',
      );
    }

    // First, remove the scheduled cancellation.
    await this.paddleService.client.subscriptions.update(
      subscription.paddleSubscriptionId,
      {
        scheduledChange: null,
      },
    );

    // Then, upgrade to Pro with immediate proration.
    await this.paddleService.client.subscriptions.update(
      subscription.paddleSubscriptionId,
      {
        items: [
          {
            priceId: proPlan.paddlePriceId,
            quantity: 1,
          },
        ],
        prorationBillingMode: 'prorated_immediately',
      },
    );

    return {
      message: 'Subscription upgrade requested successfully.',
      currentPlan: 'STARTER',
      targetPlan: 'PRO',
      prorationBillingMode: 'prorated_immediately',
    };
  }

  async cancelSubscription(accountId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { accountId },
      select: {
        status: true,
        paddleSubscriptionId: true,
        cancelAtPeriodEnd: true,
        currentPeriodEnd: true,
      },
    });

    if (!subscription) {
      throw new NotFoundException('No paid subscription found.');
    }

    if (subscription.status !== 'ACTIVE') {
      throw new ConflictException('Only active subscriptions can be canceled.');
    }

    if (subscription.cancelAtPeriodEnd) {
      throw new ConflictException(
        'Subscription cancellation is already scheduled.',
      );
    }

    if (subscription.currentPeriodEnd <= new Date()) {
      throw new ConflictException(
        'Subscription billing period has already ended.',
      );
    }

    await this.paddleService.client.subscriptions.cancel(
      subscription.paddleSubscriptionId,
      {
        effectiveFrom: 'next_billing_period',
      },
    );

    return {
      message: 'Subscription cancellation scheduled successfully.',
      cancelAtPeriodEnd: true,
      effectiveAt: subscription.currentPeriodEnd,
    };
  }

  async createCheckout(accountId: string, planCode: string) {
    if (planCode !== 'STARTER' && planCode !== 'PRO') {
      throw new Error('Invalid subscription plan.');
    }

    const [account, plan, subscription] = await Promise.all([
      this.prisma.account.findUnique({
        where: { id: accountId },
        select: { id: true, email: true },
      }),

      this.prisma.subscriptionPlan.findUnique({
        where: { code: planCode },
      }),

      this.prisma.subscription.findUnique({
        where: { accountId },
        select: { status: true },
      }),
    ]);

    if (!account) {
      throw new Error('Account not found.');
    }

    if (!plan?.paddlePriceId) {
      throw new Error('Paddle price is not configured for this plan.');
    }

    if (subscription && subscription.status !== 'CANCELED') {
      throw new ConflictException(
        'You already have a paid subscription. Cancel your current subscription and wait until it expires before purchasing another plan.',
      );
    }

    const transaction = await this.paddleService.client.transactions.create({
      items: [
        {
          priceId: plan.paddlePriceId,
          quantity: 1,
        },
      ],
      collectionMode: 'automatic',
      customData: {
        accountId: account.id,
        planCode: plan.code,
      },
    });

    if (!transaction.checkout?.url) {
      throw new Error('Paddle did not return a checkout URL.');
    }

    return {
      transactionId: transaction.id,
      checkoutUrl: transaction.checkout.url,
    };
  }
}
