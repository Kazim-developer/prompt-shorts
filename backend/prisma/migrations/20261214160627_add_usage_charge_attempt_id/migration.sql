-- AlterTable
ALTER TABLE "usage_records" ADD COLUMN     "chargeAttemptId" TEXT;

-- CreateIndex
CREATE INDEX "usage_records_chargeAttemptId_idx" ON "usage_records"("chargeAttemptId");
