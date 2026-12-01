import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';

import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AuthGuard } from './auth.guard.js';
import { EmailModule } from '../email/email.module.js';
import { GoogleStrategy } from './google.strategy.js';

@Module({
  imports: [EmailModule, PassportModule.register({ session: false })],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, GoogleStrategy],
  exports: [AuthService, AuthGuard],
})
export class AuthModule {}
