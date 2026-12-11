-- CreateEnum
CREATE TYPE "TranscriptCacheStatus" AS ENUM ('PROCESSING', 'READY');

-- AlterTable
ALTER TABLE "videos" ADD COLUMN     "sourceHash" TEXT;

-- CreateTable
CREATE TABLE "transcript_cache" (
    "id" TEXT NOT NULL,
    "sourceHash" TEXT NOT NULL,
    "status" "TranscriptCacheStatus" NOT NULL DEFAULT 'PROCESSING',
    "words" JSONB,
    "sourceDuration" DOUBLE PRECISION,
    "processingToken" TEXT,
    "leaseExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transcript_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "transcript_cache_sourceHash_key" ON "transcript_cache"("sourceHash");

-- CreateIndex
CREATE INDEX "transcript_cache_status_leaseExpiresAt_idx" ON "transcript_cache"("status", "leaseExpiresAt");

-- CreateIndex
CREATE INDEX "videos_sourceHash_idx" ON "videos"("sourceHash");
