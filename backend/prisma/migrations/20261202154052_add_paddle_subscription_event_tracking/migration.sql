-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "lastPaddleEventOccurredAt" TIMESTAMP(3),
ADD COLUMN     "paddleSubscriptionCreatedAt" TIMESTAMP(3);
