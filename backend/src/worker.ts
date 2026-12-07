import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { WorkerModule } from './workers/worker.module.js';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule);

  app.enableShutdownHooks();

  const logger = new Logger('VideoWorker');
  logger.log('Video processing worker started');

  return app;
}

await bootstrap();
