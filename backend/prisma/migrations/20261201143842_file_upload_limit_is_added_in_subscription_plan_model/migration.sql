-- AlterTable
ALTER TABLE "subscription_plans" ADD COLUMN     "maxUploadBytes" BIGINT NOT NULL DEFAULT 524288000;
