/*
  Warnings:

  - You are about to drop the column `cachedFilePath` on the `source_files` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "source_files" DROP COLUMN "cachedFilePath",
ADD COLUMN     "cachedObjectKey" TEXT;
