/*
  Warnings:

  - You are about to drop the `transcript_cache` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "SourceFileStatus" AS ENUM ('PROCESSING', 'READY');

-- CreateEnum
CREATE TYPE "SourceArtifactCacheStatus" AS ENUM ('PROCESSING', 'READY');

-- AlterTable
ALTER TABLE "videos" ADD COLUMN     "sourceFileId" TEXT;

-- DropTable
DROP TABLE "transcript_cache";

-- DropEnum
DROP TYPE "TranscriptCacheStatus";

-- CreateTable
CREATE TABLE "source_files" (
    "id" TEXT NOT NULL,
    "sourceKey" TEXT NOT NULL,
    "sourceHash" TEXT,
    "duration" DOUBLE PRECISION,
    "fileSizeBytes" BIGINT,
    "videoMetadata" JSONB,
    "cacheStatus" "SourceFileStatus" NOT NULL DEFAULT 'PROCESSING',
    "processingToken" TEXT,
    "leaseExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "source_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "source_artifact_cache" (
    "id" TEXT NOT NULL,
    "sourceHash" TEXT NOT NULL,
    "status" "SourceArtifactCacheStatus" NOT NULL DEFAULT 'PROCESSING',
    "words" JSONB,
    "sourceDuration" DOUBLE PRECISION,
    "cropTimeline" JSONB,
    "processingToken" TEXT,
    "leaseExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "source_artifact_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "source_files_sourceKey_key" ON "source_files"("sourceKey");

-- CreateIndex
CREATE INDEX "source_files_sourceHash_idx" ON "source_files"("sourceHash");

-- CreateIndex
CREATE INDEX "source_files_cacheStatus_leaseExpiresAt_idx" ON "source_files"("cacheStatus", "leaseExpiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "source_artifact_cache_sourceHash_key" ON "source_artifact_cache"("sourceHash");

-- CreateIndex
CREATE INDEX "source_artifact_cache_status_leaseExpiresAt_idx" ON "source_artifact_cache"("status", "leaseExpiresAt");

-- CreateIndex
CREATE INDEX "videos_sourceFileId_idx" ON "videos"("sourceFileId");

-- AddForeignKey
ALTER TABLE "videos" ADD CONSTRAINT "videos_sourceFileId_fkey" FOREIGN KEY ("sourceFileId") REFERENCES "source_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
