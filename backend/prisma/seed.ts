import { PrismaPg } from '@prisma/adapter-pg';
import {
  AccountRole,
  AuthProvider,
  PrismaClient,
} from '../src/generated/prisma/client.js';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

const plans = [
  {
    code: 'FREE',
    name: 'Free',
    monthlyPriceCents: 0,
    currency: 'USD',
    monthlyProcessingSeconds: 60 * 60,
    maxUploadBytes: 500 * 1024 * 1024,
  },
  {
    code: 'STARTER',
    name: 'Starter',
    monthlyPriceCents: 1900,
    currency: 'USD',
    monthlyProcessingSeconds: 300 * 60,
    maxUploadBytes: 2 * 1024 * 1024 * 1024,
    paddlePriceId: 'pri_01m9b1200jzawyykzwn5b8tw9g',
  },
  {
    code: 'PRO',
    name: 'Pro',
    monthlyPriceCents: 4900,
    currency: 'USD',
    monthlyProcessingSeconds: 1000 * 60,
    maxUploadBytes: 5 * 1024 * 1024 * 1024,
    paddlePriceId: 'pri_01m9b136dx110dntr38tyt0w9g',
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

  await prisma.account.upsert({
    where: {
      email: 'kazimbusinessman106@gmail.com',
    },
    update: {
      role: AccountRole.ADMIN,
    },
    create: {
      email: 'kazimbusinessman106@gmail.com',
      role: AccountRole.ADMIN,
      provider: AuthProvider.CREDENTIALS,
      providerAccountId: 'kazimbusinessman106@gmail.com',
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
