import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import {
  AccountRole,
  AuthProvider,
  PrismaClient,
} from '../src/generated/prisma/client.js';
import argon2 from 'argon2';
import { z } from 'zod';
import { envSchema } from '../src/config/env.validation.js';

const seedEnvSchema = envSchema
  .pick({
    DATABASE_URL: true,
    POLAR_STARTER_PRODUCT_ID: true,
    POLAR_PRO_PRODUCT_ID: true,
  })
  .extend({
    ADMIN_EMAIL: z.email(),
    ADMIN_PASSWORD: z.string().min(1),
  });

const env = seedEnvSchema.parse(process.env);

const ADMIN_NAME = 'Administrator';

const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

const plans = [
  {
    code: 'FREE',
    name: 'Free',
    monthlyPriceCents: 0,
    currency: 'USD',
    monthlyProcessingSeconds: 60 * 60,
    maxUploadBytes: BigInt(500 * 1024 * 1024),
  },
  {
    code: 'STARTER',
    name: 'Starter',
    monthlyPriceCents: 1900,
    currency: 'USD',
    monthlyProcessingSeconds: 300 * 60,
    maxUploadBytes: BigInt(2 * 1024 * 1024 * 1024),
    polarProductId: env.POLAR_STARTER_PRODUCT_ID,
  },
  {
    code: 'PRO',
    name: 'Pro',
    monthlyPriceCents: 4900,
    currency: 'USD',
    monthlyProcessingSeconds: 1000 * 60,
    maxUploadBytes: BigInt(5 * 1024 * 1024 * 1024),
    polarProductId: env.POLAR_PRO_PRODUCT_ID,
  },
];

async function main() {
  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: plan,
      create: plan,
    });
  }

  const passwordHash = await argon2.hash(env.ADMIN_PASSWORD, {
    type: argon2.argon2id,
  });

  await prisma.account.upsert({
    where: {
      email: env.ADMIN_EMAIL,
    },
    update: {
      name: ADMIN_NAME,
      role: AccountRole.ADMIN,
      provider: AuthProvider.CREDENTIALS,
      providerAccountId: env.ADMIN_EMAIL,
      passwordHash,
      emailVerifiedAt: new Date(),
    },
    create: {
      email: env.ADMIN_EMAIL,
      name: ADMIN_NAME,
      role: AccountRole.ADMIN,
      provider: AuthProvider.CREDENTIALS,
      providerAccountId: env.ADMIN_EMAIL,
      passwordHash,
      emailVerifiedAt: new Date(),
    },
  });

  console.log('Subscription plans and admin account seeded successfully.');
}

main()
  .catch((error: unknown) => {
    console.error('Failed to seed database:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
