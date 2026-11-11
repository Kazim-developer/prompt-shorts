import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './workers/worker.module.js';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule);

  app.enableShutdownHooks();

  console.log('Video processing worker started');

  return app;
}

await bootstrap();
