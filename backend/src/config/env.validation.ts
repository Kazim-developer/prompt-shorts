import { z } from 'zod';

const httpUrl = z
  .url()
  .refine(
    (value) => ['http:', 'https:'].includes(new URL(value).protocol),
    'Must be a valid HTTP or HTTPS URL',
  );

const frontendOrigin = httpUrl.refine((value) => {
  const url = new URL(value);

  return (
    url.pathname === '/' &&
    !url.search &&
    !url.hash &&
    !url.username &&
    !url.password
  );
}, 'FRONTEND_URL must be an origin without a path, query, or fragment');

const redisUrl = z
  .url()
  .refine(
    (value) => ['redis:', 'rediss:'].includes(new URL(value).protocol),
    'Must be a valid Redis URL',
  );

const databaseUrl = z
  .url()
  .refine(
    (value) => ['postgres:', 'postgresql:'].includes(new URL(value).protocol),
    'Must be a valid PostgreSQL URL',
  );

export const envSchema = z.looseObject({
  NODE_ENV: z.enum(['development', 'production', 'test']).optional(),

  PORT: z.coerce.number().int().min(1).max(65535).default(3001),

  DATABASE_URL: databaseUrl,
  REDIS_URL: redisUrl,
  FRONTEND_URL: frontendOrigin,

  OPENAI_API_KEY: z.string().min(1),
  DEEPGRAM_API_KEY: z.string().min(1),

  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  GOOGLE_CALLBACK_URL: httpUrl,

  R2_ENDPOINT: httpUrl,
  R2_BUCKET_NAME: z.string().min(1),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),

  RESEND_API_KEY: z.string().min(1),
  NO_REPLY_EMAIL: z.email(),

  POLAR_ACCESS_TOKEN: z.string().min(1),
  POLAR_WEBHOOK_SECRET: z.string().min(1),
  POLAR_ENVIRONMENT: z.enum(['sandbox', 'production']).default('production'),

  POLAR_STARTER_PRODUCT_ID: z.string().min(1),
  POLAR_PRO_PRODUCT_ID: z.string().min(1),

  FFMPEG_HW_ACCELERATION: z.enum(['auto', 'vaapi', 'cpu']).optional(),

  FFMPEG_VAAPI_DEVICE: z.string().min(1).optional(),
});

export function validateEnvironment(config: Record<string, unknown>) {
  return envSchema.parse(config);
}
