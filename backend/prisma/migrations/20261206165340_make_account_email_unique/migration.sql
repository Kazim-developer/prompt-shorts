/*
  Warnings:

  - A unique constraint covering the columns `[email]` on the table `Account` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Account_email_idx";

-- CreateIndex
CREATE UNIQUE INDEX "Account_email_key" ON "Account"("email");
