/*
  Warnings:

  - You are about to drop the column `paddleCustomerId` on the `Account` table. All the data in the column will be lost.
  - You are about to drop the column `paddlePriceId` on the `subscription_plans` table. All the data in the column will be lost.
  - You are about to drop the column `paddleProductId` on the `subscription_plans` table. All the data in the column will be lost.
  - You are about to drop the column `lastPaddleEventOccurredAt` on the `subscriptions` table. All the data in the column will be lost.
  - You are about to drop the column `paddleCustomerId` on the `subscriptions` table. All the data in the column will be lost.
  - You are about to drop the column `paddleSubscriptionCreatedAt` on the `subscriptions` table. All the data in the column will be lost.
  - You are about to drop the column `paddleSubscriptionId` on the `subscriptions` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[polarCustomerId]` on the table `Account` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[polarProductId]` on the table `subscription_plans` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[polarSubscriptionId]` on the table `subscriptions` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `polarSubscriptionId` to the `subscriptions` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "Account_paddleCustomerId_key";

-- DropIndex
DROP INDEX "subscription_plans_paddlePriceId_key";

-- DropIndex
DROP INDEX "subscriptions_paddleSubscriptionId_key";

-- AlterTable
ALTER TABLE "Account" DROP COLUMN "paddleCustomerId",
ADD COLUMN     "polarCustomerId" TEXT;

-- AlterTable
ALTER TABLE "subscription_plans" DROP COLUMN "paddlePriceId",
DROP COLUMN "paddleProductId",
ADD COLUMN     "polarProductId" TEXT;

-- AlterTable
ALTER TABLE "subscriptions" DROP COLUMN "lastPaddleEventOccurredAt",
DROP COLUMN "paddleCustomerId",
DROP COLUMN "paddleSubscriptionCreatedAt",
DROP COLUMN "paddleSubscriptionId",
ADD COLUMN     "lastPolarEventOccurredAt" TIMESTAMP(3),
ADD COLUMN     "polarCustomerId" TEXT,
ADD COLUMN     "polarSubscriptionCreatedAt" TIMESTAMP(3),
ADD COLUMN     "polarSubscriptionId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Account_polarCustomerId_key" ON "Account"("polarCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_plans_polarProductId_key" ON "subscription_plans"("polarProductId");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_polarSubscriptionId_key" ON "subscriptions"("polarSubscriptionId");
