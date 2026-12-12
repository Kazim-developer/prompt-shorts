-- AlterTable
ALTER TABLE "source_artifact_cache" ADD COLUMN     "cropLeaseExpiresAt" TIMESTAMP(3),
ADD COLUMN     "cropProcessingToken" TEXT;
