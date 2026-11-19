import dotenv from 'dotenv';

dotenv.config({ path: '../.env' });
import { Queue } from 'bullmq';

const redisUrl = new URL(process.env.REDIS_URL);

const queue = new Queue('video-processing', {
  connection: {
    host: redisUrl.hostname,
    port: Number(redisUrl.port || 6379),
    username: redisUrl.username
      ? decodeURIComponent(redisUrl.username)
      : undefined,
    password: redisUrl.password
      ? decodeURIComponent(redisUrl.password)
      : undefined,
    db: Number(redisUrl.pathname.slice(1) || 0),
    ...(redisUrl.protocol === 'rediss:' ? { tls: {} } : {}),
  },
});

try {
  const job = await queue.add(
    'process-video',
    {
      videoId: 'test-duplicate-lease-001',
      sourceKey: 'test/duplicate-lease-test.mp4',
      prompt: 'Duplicate lease test',
    },
    {
      jobId: 'duplicate-test-001',
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
      removeOnComplete: 100,
      removeOnFail: 500,
    },
  );

  console.log('Test job enqueued:', job.id);
} finally {
  await queue.close();
}
