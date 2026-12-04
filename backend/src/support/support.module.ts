import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';

import { AuthModule } from '../auth/auth.module.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { SupportController } from './support.controller.js';
import { SupportService } from './support.service.js';
import { AdminGuard } from '../auth/admin.guard.js';

@Module({
  imports: [AuthModule, BullModule.registerQueue({ name: 'email' })],
  controllers: [SupportController],
  providers: [SupportService, AuthGuard, AdminGuard],
})
export class SupportModule {}
