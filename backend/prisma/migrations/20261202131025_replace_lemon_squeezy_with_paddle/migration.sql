/*
  Warnings:

  - You are about to drop the column `lemonSqueezyProductId` on the `subscription_plans` table. All the data in the column will be lost.
  - You are about to drop the column `lemonSqueezyVariantId` on the `subscription_plans` table. All the data in the column will be lost.
  - You are about to drop the column `lemonSqueezyCustomerId` on the `subscriptions` table. All the data in the column will be lost.
  - You are about to drop the column `lemonSqueezyOrderId` on the `subscriptions` table. All the data in the column will be lost.
  - You are about to drop the column `lemonSqueezySubscriptionId` on the `subscriptions` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[paddlePriceId]` on the table `subscription_plans` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[paddleSubscriptionId]` on the table `subscriptions` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `paddleSubscriptionId` to the `subscriptions` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "subscription_plans_lemonSqueezyVariantId_key";

-- DropIndex
DROP INDEX "subscriptions_lemonSqueezySubscriptionId_key";

-- AlterTable
ALTER TABLE "subscription_plans" DROP COLUMN "lemonSqueezyProductId",
DROP COLUMN "lemonSqueezyVariantId",
ADD COLUMN     "paddlePriceId" TEXT,
ADD COLUMN     "paddleProductId" TEXT;

-- AlterTable
ALTER TABLE "subscriptions" DROP COLUMN "lemonSqueezyCustomerId",
DROP COLUMN "lemonSqueezyOrderId",
DROP COLUMN "lemonSqueezySubscriptionId",
ADD COLUMN     "paddleCustomerId" TEXT,
ADD COLUMN     "paddleSubscriptionId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "subscription_plans_paddlePriceId_key" ON "subscription_plans"("paddlePriceId");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_paddleSubscriptionId_key" ON "subscriptions"("paddleSubscriptionId");
