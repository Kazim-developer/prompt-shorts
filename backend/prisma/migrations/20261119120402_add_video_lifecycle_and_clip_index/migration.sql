/*
  Warnings:

  - A unique constraint covering the columns `[videoId,clipIndex]` on the table `clips` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `clipIndex` to the `clips` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "clips" ADD COLUMN     "clipIndex" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "videos" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "expiresAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "clips_videoId_clipIndex_key" ON "clips"("videoId", "clipIndex");
