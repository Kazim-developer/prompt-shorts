import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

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
  },
  {
    code: 'PRO',
    name: 'Pro',
    monthlyPriceCents: 4900,
    currency: 'USD',
    monthlyProcessingSeconds: 1000 * 60,
    maxUploadBytes: 5 * 1024 * 1024 * 1024,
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

  console.log('Subscription plans seeded successfully.');
}

main()
  .catch((error: unknown) => {
    console.error('Failed to seed subscription plans:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
