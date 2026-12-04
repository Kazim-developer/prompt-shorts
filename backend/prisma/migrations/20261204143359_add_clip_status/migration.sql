-- CreateEnum
CREATE TYPE "ClipStatus" AS ENUM ('UPLOADING', 'READY');

-- AlterTable
ALTER TABLE "clips" ADD COLUMN     "status" "ClipStatus" NOT NULL DEFAULT 'UPLOADING';
