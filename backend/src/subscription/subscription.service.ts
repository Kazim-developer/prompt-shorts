import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { PolarService } from './polar/polar.service.js';

@Injectable()
export class SubscriptionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly polarService: PolarService,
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
      include: {
        plan: true,
        pendingPlan: true,
      },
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
        id: plan.id,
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
            pendingPlan: subscription.pendingPlan
              ? {
                  code: subscription.pendingPlan.code,
                  name: subscription.pendingPlan.name,
                }
              : null,
            pendingPlanEffectiveAt: subscription.pendingPlanEffectiveAt,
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

  async reconcileProcessingDuration(
    videoId: string,
    actualDurationSeconds: number,
  ) {
    if (!Number.isFinite(actualDurationSeconds) || actualDurationSeconds <= 0) {
      throw new Error('Invalid actual source duration.');
    }

    const actualSeconds = Math.ceil(actualDurationSeconds);

    return this.prisma.$transaction(
      async (tx) => {
        const video = await tx.video.findUnique({
          where: { id: videoId },
          select: {
            id: true,
            accountId: true,
            sourceFileId: true,
            sourceKey: true,
            createdAt: true,
          },
        });

        if (!video?.sourceFileId) {
          throw new Error(`Source file not found for video: ${videoId}`);
        }

        await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(
          hashtextextended(${video.sourceKey}, 0)
        )
      `;

        const periodFilter = {
          billingPeriodStart: { lte: video.createdAt },
          billingPeriodEnd: { gt: video.createdAt },
        };

        const consumptions = await tx.usageRecord.findMany({
          where: {
            accountId: video.accountId,
            sourceFileId: video.sourceFileId,
            type: 'CONSUMPTION',
            ...periodFilter,
          },
          orderBy: { createdAt: 'desc' },
        });

        if (consumptions.length === 0) {
          throw new Error(
            `Source processing reservation not found for video: ${videoId}`,
          );
        }

        const refunds = await tx.usageRecord.findMany({
          where: {
            accountId: video.accountId,
            sourceFileId: video.sourceFileId,
            type: 'REFUND',
            ...periodFilter,
          },
          select: {
            chargeAttemptId: true,
            videoId: true,
          },
        });

        const refundedAttempts = new Set(
          refunds
            .map((refund) => refund.chargeAttemptId ?? refund.videoId)
            .filter((id): id is string => id !== null),
        );

        const consumption = consumptions.find((record) => {
          const attemptId = record.chargeAttemptId ?? record.videoId;

          return attemptId !== null && !refundedAttempts.has(attemptId);
        });

        if (!consumption) {
          throw new Error(
            `No active source processing reservation found for video: ${videoId}`,
          );
        }

        const chargeAttemptId =
          consumption.chargeAttemptId ?? consumption.videoId;

        if (!chargeAttemptId) {
          throw new Error('Charge attempt identity is missing.');
        }

        await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(
          hashtextextended(
            ${`usage:${consumption.accountId}:${consumption.billingPeriodStart.toISOString()}`},
            0
          )
        )
      `;

        const idempotencyKey = `source:${video.sourceFileId}:attempt:${chargeAttemptId}:duration-reconciliation`;

        const existingAdjustment = await tx.usageRecord.findUnique({
          where: { idempotencyKey },
        });

        if (existingAdjustment) {
          return existingAdjustment;
        }

        const difference = actualSeconds - consumption.processingSeconds;

        if (difference === 0) {
          return null;
        }

        if (difference > 0) {
          const monthlyLimit = consumption.monthlyLimitSeconds;

          if (
            monthlyLimit === null ||
            monthlyLimit === undefined ||
            !Number.isSafeInteger(monthlyLimit) ||
            monthlyLimit <= 0
          ) {
            throw new Error(
              'The original billing-period allowance snapshot is unavailable.',
            );
          }

          const records = await tx.usageRecord.findMany({
            where: {
              accountId: consumption.accountId,
              billingPeriodStart: consumption.billingPeriodStart,
              billingPeriodEnd: consumption.billingPeriodEnd,
            },
            select: {
              type: true,
              processingSeconds: true,
            },
          });

          const consumedSeconds = records.reduce((total, record) => {
            if (record.type === 'REFUND') {
              return total - record.processingSeconds;
            }

            return total + record.processingSeconds;
          }, 0);

          if (consumedSeconds + difference > monthlyLimit) {
            throw new Error(
              'Insufficient processing allowance for the actual source duration.',
            );
          }
        }

        return tx.usageRecord.create({
          data: {
            accountId: consumption.accountId,
            videoId: consumption.videoId,
            sourceFileId: video.sourceFileId,
            chargeAttemptId,
            monthlyLimitSeconds: consumption.monthlyLimitSeconds,
            type: 'ADJUSTMENT',
            processingSeconds: difference,
            reason: 'Reconciliation with actual source duration',
            billingPeriodStart: consumption.billingPeriodStart,
            billingPeriodEnd: consumption.billingPeriodEnd,
            idempotencyKey,
          },
        });
      },
      {
        isolationLevel: 'Serializable',
      },
    );
  }

  async refundProcessingAllowance(videoId: string) {
    return this.prisma.$transaction(
      async (tx) => {
        const video = await tx.video.findUnique({
          where: { id: videoId },
          select: {
            id: true,
            accountId: true,
            sourceFileId: true,
            sourceKey: true,
            createdAt: true,
          },
        });

        if (!video?.sourceFileId) {
          return null;
        }

        // Serialize refunds against new reservations for this source.
        await tx.$executeRaw`
          SELECT pg_advisory_xact_lock(
            hashtextextended(${video.sourceKey}, 0)
          )
        `;

        const consumption = await tx.usageRecord.findFirst({
          where: {
            accountId: video.accountId,
            sourceFileId: video.sourceFileId,
            videoId,
            type: 'CONSUMPTION',
            billingPeriodStart: { lte: video.createdAt },
            billingPeriodEnd: { gt: video.createdAt },
          },
          orderBy: { createdAt: 'desc' },
        });

        // Only the extraction that created the charge can refund it.
        if (!consumption) {
          return null;
        }

        const chargeAttemptId =
          consumption.chargeAttemptId ?? consumption.videoId;

        if (!chargeAttemptId) {
          return null;
        }

        const refundKey = `source:${video.sourceFileId}:attempt:${chargeAttemptId}:refund`;

        // Lock the account's billing-period ledger as well.
        await tx.$executeRaw`
          SELECT pg_advisory_xact_lock(
            hashtextextended(
              ${`usage:${consumption.accountId}:${consumption.billingPeriodStart.toISOString()}`},
              0
            )
          )
        `;

        const existingRefund = await tx.usageRecord.findUnique({
          where: { idempotencyKey: refundKey },
        });

        if (existingRefund) {
          return existingRefund;
        }

        // Do not refund a charge already shared by another extraction.
        const otherExtractions = await tx.video.count({
          where: {
            sourceFileId: video.sourceFileId,
            id: { not: videoId },
            createdAt: {
              gte: consumption.billingPeriodStart,
              lt: consumption.billingPeriodEnd,
            },
          },
        });

        if (otherExtractions > 0) {
          return null;
        }

        const adjustments = await tx.usageRecord.findMany({
          where: {
            accountId: consumption.accountId,
            sourceFileId: video.sourceFileId,
            chargeAttemptId,
            type: 'ADJUSTMENT',
            billingPeriodStart: consumption.billingPeriodStart,
            billingPeriodEnd: consumption.billingPeriodEnd,
          },
          select: {
            processingSeconds: true,
          },
        });

        const netConsumedSeconds =
          consumption.processingSeconds +
          adjustments.reduce(
            (total, adjustment) => total + adjustment.processingSeconds,
            0,
          );

        if (netConsumedSeconds <= 0) {
          return null;
        }

        return tx.usageRecord.create({
          data: {
            accountId: consumption.accountId,
            videoId,
            sourceFileId: video.sourceFileId,
            chargeAttemptId,
            monthlyLimitSeconds: consumption.monthlyLimitSeconds,
            type: 'REFUND',
            processingSeconds: netConsumedSeconds,
            reason: 'Queue submission failed',
            billingPeriodStart: consumption.billingPeriodStart,
            billingPeriodEnd: consumption.billingPeriodEnd,
            idempotencyKey: refundKey,
          },
        });
      },
      {
        isolationLevel: 'Serializable',
      },
    );
  }

  async provisionPolarSubscription(
    data: {
      id: string;
      status: string;
      customer_id: string;
      created_at: string;
      product_id: string;
      current_period_start: string;
      current_period_end: string;
      cancel_at_period_end: boolean;
      canceled_at: string | null;
      customer: {
        id: string;
        external_id?: string | null;
      };
      pending_update?: {
        product_id: string | null;
        applies_at: string;
      } | null;
    },
    eventOccurredAt: Date,
  ) {
    // 1. Validate subscription and account identity.
    const accountId = data.customer?.external_id;

    if (
      !accountId ||
      !data.id ||
      !data.customer_id ||
      data.customer.id !== data.customer_id ||
      !data.product_id
    ) {
      throw new Error(
        'Polar subscription is missing required account or subscription identifiers.',
      );
    }

    if (
      !(eventOccurredAt instanceof Date) ||
      !Number.isFinite(eventOccurredAt.getTime())
    ) {
      throw new Error('Invalid Polar event timestamp.');
    }

    const polarCreatedAt = new Date(data.created_at);

    if (!Number.isFinite(polarCreatedAt.getTime())) {
      throw new Error('Invalid Polar subscription creation timestamp.');
    }

    // 2. Map Polar statuses. Trials do not grant paid access.
    const statusMap = {
      active: 'ACTIVE',
      past_due: 'PAST_DUE',
      paused: 'PAUSED',
      canceled: 'CANCELED',
      unpaid: 'UNPAID',
      incomplete: 'EXPIRED',
      incomplete_expired: 'EXPIRED',
      trial_ended: 'EXPIRED',
    } as const;

    const status = statusMap[data.status as keyof typeof statusMap];

    if (!status) {
      throw new Error(`Unsupported Polar subscription status: ${data.status}`);
    }

    // 3. Validate billing period.
    let currentPeriodStart = new Date(data.current_period_start);
    let currentPeriodEnd = new Date(data.current_period_end);

    if (
      !Number.isFinite(currentPeriodStart.getTime()) ||
      !Number.isFinite(currentPeriodEnd.getTime()) ||
      currentPeriodEnd <= currentPeriodStart
    ) {
      throw new Error('Invalid Polar subscription billing period.');
    }

    const canceledAt = data.canceled_at ? new Date(data.canceled_at) : null;

    if (canceledAt && !Number.isFinite(canceledAt.getTime())) {
      throw new Error('Invalid Polar cancellation timestamp.');
    }

    // 4. Validate and update atomically.
    return this.prisma.$transaction(
      async (tx) => {
        const [account, plan, existing, customerAccount] = await Promise.all([
          tx.account.findUnique({
            where: { id: accountId },
            select: {
              id: true,
              polarCustomerId: true,
            },
          }),

          tx.subscriptionPlan.findFirst({
            where: {
              polarProductId: data.product_id,
              isActive: true,
              code: { in: ['STARTER', 'PRO'] },
            },
          }),

          tx.subscription.findUnique({
            where: { accountId },
          }),

          tx.account.findUnique({
            where: { polarCustomerId: data.customer_id },
            select: { id: true },
          }),
        ]);

        if (!account) {
          throw new Error(`PromptShorts account not found: ${accountId}`);
        }

        if (
          account.polarCustomerId &&
          account.polarCustomerId !== data.customer_id
        ) {
          throw new Error(
            'PromptShorts account is already associated with a different Polar customer. Manual reconciliation is required.',
          );
        }

        if (customerAccount && customerAccount.id !== accountId) {
          throw new Error(
            'Polar customer is already associated with another PromptShorts account.',
          );
        }

        if (!plan) {
          throw new Error(
            `No active PromptShorts plan matches Polar product: ${data.product_id}`,
          );
        }

        const pendingPlan = data.pending_update?.product_id
          ? await tx.subscriptionPlan.findFirst({
              where: {
                polarProductId: data.pending_update.product_id,
                isActive: true,
                code: { in: ['STARTER', 'PRO'] },
              },
            })
          : null;

        if (data.pending_update?.product_id && !pendingPlan) {
          throw new Error(
            `No active PromptShorts plan matches pending Polar product: ${data.pending_update.product_id}`,
          );
        }

        const pendingPlanEffectiveAt = data.pending_update
          ? new Date(data.pending_update.applies_at)
          : null;

        if (
          pendingPlanEffectiveAt &&
          !Number.isFinite(pendingPlanEffectiveAt.getTime())
        ) {
          throw new Error(
            'Invalid pending Polar subscription update timestamp.',
          );
        }

        // 5. Prevent an older subscription replacing a newer one.
        if (existing && existing.polarSubscriptionId !== data.id) {
          if (!existing.polarSubscriptionCreatedAt) {
            throw new Error(
              'Existing Polar subscription has no creation timestamp. Manual reconciliation is required.',
            );
          }

          if (polarCreatedAt <= existing.polarSubscriptionCreatedAt) {
            return { applied: false, reason: 'STALE_SUBSCRIPTION' };
          }
        }

        // 6. Reject duplicate or older events.
        if (
          existing?.polarSubscriptionId === data.id &&
          existing.lastPolarEventOccurredAt &&
          eventOccurredAt <= existing.lastPolarEventOccurredAt
        ) {
          return { applied: false, reason: 'STALE_EVENT' };
        }

        // 7. Associate the Polar customer with this account.
        if (!account.polarCustomerId) {
          await tx.account.update({
            where: { id: accountId },
            data: { polarCustomerId: data.customer_id },
          });
        }

        const subscriptionData = {
          planId: plan.id,
          polarSubscriptionId: data.id,
          polarCustomerId: data.customer_id,
          polarSubscriptionCreatedAt: polarCreatedAt,
          lastPolarEventOccurredAt: eventOccurredAt,
          status,
          currentPeriodStart,
          currentPeriodEnd,
          cancelAtPeriodEnd: data.cancel_at_period_end,
          canceledAt,
          pendingPlanId: pendingPlan?.id ?? null,
          pendingPlanEffectiveAt,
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
        select: {
          status: true,
          currentPeriodEnd: true,
        },
      }),
    ]);

    if (!account) {
      throw new NotFoundException('Account not found.');
    }

    if (!plan?.isActive || !plan.polarProductId) {
      throw new NotFoundException(
        'Polar product is not configured for this plan.',
      );
    }

    if (
      subscription &&
      (subscription.status !== 'CANCELED' ||
        subscription.currentPeriodEnd > new Date())
    ) {
      throw new ConflictException(
        'You already have a paid subscription. Wait until your current subscription expires before purchasing another plan.',
      );
    }

    const checkout = await this.polarService.client.checkouts.create({
      products: [plan.polarProductId],
      external_customer_id: account.id,
      customer_email: account.email,
      metadata: {
        accountId: account.id,
        planCode: plan.code,
      },
    });

    if (!checkout.url) {
      throw new Error('Polar did not return a checkout URL.');
    }

    return {
      checkoutId: checkout.id,
      checkoutUrl: checkout.url,
    };
  }

  async upgradeSubscription(accountId: string) {
    const [subscription, proPlan] = await Promise.all([
      this.prisma.subscription.findUnique({
        where: { accountId },
        include: { plan: true },
      }),
      this.prisma.subscriptionPlan.findUnique({
        where: { code: 'PRO' },
      }),
    ]);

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

    if (subscription.cancelAtPeriodEnd) {
      throw new ConflictException(
        'Please undo your scheduled cancellation before upgrading.',
      );
    }

    if (!proPlan?.isActive || !proPlan.polarProductId) {
      throw new NotFoundException('Polar Pro product is not configured.');
    }

    await this.polarService.client.subscriptions.update(
      subscription.polarSubscriptionId,
      {
        product_id: proPlan.polarProductId,
        proration_behavior: 'invoice',
      },
    );

    return {
      message: 'Your upgrade to Pro has been submitted.',
    };
  }

  async downgradeSubscription(accountId: string) {
    const [subscription, starterPlan] = await Promise.all([
      this.prisma.subscription.findUnique({
        where: { accountId },
        include: { plan: true },
      }),
      this.prisma.subscriptionPlan.findUnique({
        where: { code: 'STARTER' },
      }),
    ]);

    if (!subscription?.polarSubscriptionId) {
      throw new NotFoundException('No paid subscription found.');
    }

    if (subscription.status !== 'ACTIVE') {
      throw new ConflictException(
        'Only active subscriptions can be downgraded.',
      );
    }

    if (subscription.plan.code !== 'PRO') {
      throw new ConflictException(
        'Only Pro subscriptions can be downgraded to Starter.',
      );
    }

    if (subscription.cancelAtPeriodEnd) {
      throw new ConflictException(
        'Please undo your scheduled cancellation before downgrading.',
      );
    }

    if (subscription.pendingPlanId) {
      throw new ConflictException(
        'A plan change is already scheduled for this subscription.',
      );
    }

    if (!starterPlan?.isActive || !starterPlan.polarProductId) {
      throw new NotFoundException('Polar Starter product is not configured.');
    }

    const updatedSubscription =
      await this.polarService.client.subscriptions.update(
        subscription.polarSubscriptionId,
        {
          product_id: starterPlan.polarProductId,
          proration_behavior: 'next_period',
        },
      );

    const pendingUpdate = updatedSubscription.pending_update;

    if (
      !pendingUpdate ||
      pendingUpdate.product_id !== starterPlan.polarProductId
    ) {
      throw new Error('Polar did not confirm the scheduled downgrade.');
    }

    const effectiveAt = new Date(pendingUpdate.applies_at);

    if (!Number.isFinite(effectiveAt.getTime())) {
      throw new Error('Polar returned an invalid downgrade effective date.');
    }

    return {
      message: 'Your downgrade to Starter has been scheduled.',
      effectiveAt,
    };
  }

  async cancelSubscription(accountId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { accountId },
    });

    if (!subscription?.polarSubscriptionId) {
      throw new Error('No paid subscription found.');
    }

    if (
      subscription.status !== 'ACTIVE' ||
      subscription.currentPeriodEnd <= new Date()
    ) {
      throw new ConflictException(
        'There is no active paid subscription to cancel.',
      );
    }

    if (subscription.cancelAtPeriodEnd) {
      throw new ConflictException(
        'Subscription is already scheduled for cancellation.',
      );
    }

    await this.polarService.client.subscriptions.update(
      subscription.polarSubscriptionId,
      {
        cancel_at_period_end: true,
      },
    );

    return {
      message: 'Subscription cancellation scheduled successfully.',
      currentPeriodEnd: subscription.currentPeriodEnd,
    };
  }

  async undoCancellation(accountId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { accountId },
    });

    if (!subscription?.polarSubscriptionId) {
      throw new NotFoundException('Subscription not found.');
    }

    if (subscription.status !== 'ACTIVE' || !subscription.cancelAtPeriodEnd) {
      throw new ConflictException(
        'There is no scheduled cancellation to undo.',
      );
    }

    await this.polarService.client.subscriptions.update(
      subscription.polarSubscriptionId,
      {
        cancel_at_period_end: false,
      },
    );

    return {
      message: 'Subscription cancellation has been reversed.',
    };
  }
}
