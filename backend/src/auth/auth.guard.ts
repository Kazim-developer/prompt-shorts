import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string | null;
    provider: string;
    emailVerifiedAt: Date | null;
    role: 'USER' | 'ADMIN';
  };
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const sessionToken = request.cookies?.session;

    if (!sessionToken || typeof sessionToken !== 'string') {
      throw new UnauthorizedException('Authentication required');
    }

    const account = await this.authService.validateSession(sessionToken);

    if (!account) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    request.user = account;

    return true;
  }
}
