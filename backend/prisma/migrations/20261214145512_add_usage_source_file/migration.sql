-- AlterTable
ALTER TABLE "usage_records" ADD COLUMN     "sourceFileId" TEXT;

-- CreateIndex
CREATE INDEX "usage_records_sourceFileId_idx" ON "usage_records"("sourceFileId");

-- AddForeignKey
ALTER TABLE "usage_records" ADD CONSTRAINT "usage_records_sourceFileId_fkey" FOREIGN KEY ("sourceFileId") REFERENCES "source_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
