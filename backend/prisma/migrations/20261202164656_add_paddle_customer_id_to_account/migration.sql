/*
  Warnings:

  - A unique constraint covering the columns `[paddleCustomerId]` on the table `Account` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Account" ADD COLUMN     "paddleCustomerId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Account_paddleCustomerId_key" ON "Account"("paddleCustomerId");
