import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';

import { createHash, randomBytes } from 'node:crypto';
import { LoginDto } from './dto/login.dto.js';

import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ConfigService } from '@nestjs/config';
import { AuthProvider } from '../generated/prisma/client.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('email')
    private readonly emailQueue: Queue,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const name = dto.name.trim();

    if (!name) {
      throw new BadRequestException('Name is required');
    }

    if (name.toLowerCase() === email) {
      throw new BadRequestException('Name and email cannot be the same');
    }

    const existingAccount = await this.prisma.account.findFirst({
      where: { email },
    });

    if (existingAccount) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    try {
      const verificationToken = randomBytes(32).toString('hex');

      const tokenHash = createHash('sha256')
        .update(verificationToken)
        .digest('hex');

      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      const account = await this.prisma.$transaction(async (tx) => {
        const newAccount = await tx.account.create({
          data: {
            email,
            name,
            provider: AuthProvider.CREDENTIALS,
            providerAccountId: email,
            passwordHash,
          },
          select: {
            id: true,
            email: true,
            name: true,
            provider: true,
            createdAt: true,
          },
        });

        await tx.emailVerificationToken.create({
          data: {
            tokenHash,
            accountId: newAccount.id,
            expiresAt,
          },
        });

        return newAccount;
      });

      const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');

      const verificationUrl = `${frontendUrl}/auth/verify-email?token=${verificationToken}`;

      await this.emailQueue.add(
        'verification',
        {
          to: account.email,
          verificationUrl,
        },
        {
          attempts: 5,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
          removeOnComplete: true,
          removeOnFail: false,
        },
      );

      return account;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }

      throw error;
    }
  }

  async requestPasswordReset(emailInput: string) {
    const email = emailInput.trim().toLowerCase();

    const account = await this.prisma.account.findFirst({
      where: {
        provider: AuthProvider.CREDENTIALS,
        providerAccountId: email,
      },
      select: {
        id: true,
        email: true,
      },
    });

    // Always return the same response to prevent account enumeration.
    if (!account) {
      return {
        message: 'If an account exists, a password reset email will be sent.',
      };
    }

    const resetToken = randomBytes(32).toString('hex');

    const tokenHash = createHash('sha256').update(resetToken).digest('hex');

    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await this.prisma.$transaction(async (tx) => {
      // Invalidate any previously issued reset tokens for this account.
      await tx.passwordResetToken.deleteMany({
        where: { accountId: account.id },
      });

      await tx.passwordResetToken.create({
        data: {
          tokenHash,
          accountId: account.id,
          expiresAt,
        },
      });
    });

    const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');

    const resetUrl = `${frontendUrl}/auth/reset-password?token=${resetToken}`;

    await this.emailQueue.add(
      'password-reset',
      {
        to: account.email,
        resetUrl,
      },
      {
        attempts: 5,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );

    return {
      message: 'If an account exists, a password reset email will be sent.',
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');

    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!resetToken || resetToken.expiresAt <= new Date()) {
      throw new UnauthorizedException('Invalid or expired password reset link');
    }

    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });

    await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.passwordResetToken.deleteMany({
        where: {
          id: resetToken.id,
          tokenHash,
          expiresAt: { gt: new Date() },
        },
      });

      if (consumed.count !== 1) {
        throw new UnauthorizedException(
          'Invalid or expired password reset link',
        );
      }

      await tx.account.update({
        where: { id: resetToken.accountId },
        data: { passwordHash },
      });

      await tx.session.deleteMany({
        where: { accountId: resetToken.accountId },
      });
    });

    return { message: 'Password reset successfully' };
  }

  async getPasswordResetInfo(token: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');

    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: {
        account: {
          select: {
            email: true,
          },
        },
      },
    });

    if (!resetToken || resetToken.expiresAt <= new Date()) {
      throw new UnauthorizedException('Invalid or expired password reset link');
    }

    return {
      email: resetToken.account.email,
    };
  }

  async verifyEmail(token: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');

    return this.prisma.$transaction(async (tx) => {
      const verificationToken = await tx.emailVerificationToken.findUnique({
        where: { tokenHash },
      });

      if (!verificationToken) {
        throw new UnauthorizedException('Invalid or expired verification link');
      }

      if (verificationToken.expiresAt <= new Date()) {
        throw new UnauthorizedException('Invalid or expired verification link');
      }

      const consumed = await tx.emailVerificationToken.deleteMany({
        where: {
          id: verificationToken.id,
          tokenHash,
          expiresAt: { gt: new Date() },
        },
      });

      if (consumed.count !== 1) {
        throw new UnauthorizedException('Invalid or expired verification link');
      }

      await tx.account.update({
        where: { id: verificationToken.accountId },
        data: { emailVerifiedAt: new Date() },
      });

      return { message: 'Email verified successfully' };
    });
  }

  async requestEmailVerification(emailInput: string) {
    const email = emailInput.trim().toLowerCase();

    const account = await this.prisma.account.findFirst({
      where: {
        provider: AuthProvider.CREDENTIALS,
        providerAccountId: email,
      },
      select: {
        id: true,
        email: true,
        emailVerifiedAt: true,
      },
    });

    const genericMessage =
      'If an unverified account exists, a verification email will be sent.';

    if (!account || account.emailVerifiedAt) {
      return { message: genericMessage };
    }

    const verificationToken = randomBytes(32).toString('hex');

    const tokenHash = createHash('sha256')
      .update(verificationToken)
      .digest('hex');

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.deleteMany({
        where: { accountId: account.id },
      });

      await tx.emailVerificationToken.create({
        data: {
          tokenHash,
          accountId: account.id,
          expiresAt,
        },
      });
    });

    const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');

    const verificationUrl = `${frontendUrl}/auth/verify-email?token=${verificationToken}`;

    await this.emailQueue.add(
      'verification',
      {
        to: account.email,
        verificationUrl,
      },
      {
        attempts: 5,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );

    return { message: genericMessage };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const account = await this.prisma.account.findFirst({
      where: {
        provider: AuthProvider.CREDENTIALS,
        providerAccountId: email,
      },
    });

    if (!account?.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordValid = await argon2.verify(
      account.passwordHash,
      dto.password,
    );

    if (!passwordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!account.emailVerifiedAt) {
      throw new ForbiddenException(
        'Please verify your email before logging in',
      );
    }

    const sessionToken = randomBytes(32).toString('hex');

    const tokenHash = createHash('sha256').update(sessionToken).digest('hex');

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await this.prisma.session.create({
      data: {
        tokenHash,
        accountId: account.id,
        expiresAt,
      },
    });

    return {
      sessionToken,
      expiresAt,
      account: {
        id: account.id,
        email: account.email,
        name: account.name,
        provider: account.provider,
        emailVerifiedAt: account.emailVerifiedAt,
        role: account.role,
      },
    };
  }

  async googleLogin(googleUser: {
    providerAccountId: string;
    email: string;
    name: string | null;
    emailVerified: boolean;
    accessToken: string;
    refreshToken: string | null;
  }) {
    if (!googleUser.emailVerified) {
      throw new ForbiddenException(
        'Your Google account email must be verified',
      );
    }

    const email = googleUser.email.trim().toLowerCase();
    const googleName = googleUser.name?.trim() || null;

    const existingGoogleAccount = await this.prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: AuthProvider.GOOGLE,
          providerAccountId: googleUser.providerAccountId,
        },
      },
      select: {
        id: true,
      },
    });

    const existingEmailAccount = await this.prisma.account.findFirst({
      where: { email },
      select: {
        id: true,
      },
    });

    if (
      existingEmailAccount &&
      existingEmailAccount.id !== existingGoogleAccount?.id
    ) {
      throw new ConflictException(
        'An account with this email already exists. Please use your original sign-in method.',
      );
    }

    const account = await this.prisma.account.upsert({
      where: {
        provider_providerAccountId: {
          provider: AuthProvider.GOOGLE,
          providerAccountId: googleUser.providerAccountId,
        },
      },
      create: {
        provider: AuthProvider.GOOGLE,
        providerAccountId: googleUser.providerAccountId,
        email,
        name: googleName ?? 'Google User',
        emailVerifiedAt: new Date(),
        accessToken: googleUser.accessToken,
        refreshToken: googleUser.refreshToken,
      },
      update: {
        email,
        ...(googleName ? { name: googleName } : {}),
        emailVerifiedAt: new Date(),
        accessToken: googleUser.accessToken,
        refreshToken: googleUser.refreshToken,
      },
    });

    const sessionToken = randomBytes(32).toString('hex');

    const tokenHash = createHash('sha256').update(sessionToken).digest('hex');

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.session.create({
      data: {
        tokenHash,
        accountId: account.id,
        expiresAt,
      },
    });

    return {
      sessionToken,
      expiresAt,
      account: {
        id: account.id,
        email: account.email,
        name: account.name,
        provider: account.provider,
      },
    };
  }

  async validateSession(sessionToken: string) {
    const tokenHash = createHash('sha256').update(sessionToken).digest('hex');

    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: {
        account: {
          select: {
            id: true,
            email: true,
            name: true,
            provider: true,
            emailVerifiedAt: true,
            role: true,
          },
        },
      },
    });

    if (!session) {
      return null;
    }

    if (session.expiresAt <= new Date()) {
      await this.prisma.session.deleteMany({
        where: {
          id: session.id,
          expiresAt: { lte: new Date() },
        },
      });

      return null;
    }

    return {
      id: session.account.id,
      email: session.account.email,
      name: session.account.name,
      provider: session.account.provider,
      emailVerifiedAt: session.account.emailVerifiedAt,
      role: session.account.role,
    };
  }

  async logout(sessionToken: string): Promise<void> {
    const tokenHash = createHash('sha256').update(sessionToken).digest('hex');

    await this.prisma.session.deleteMany({
      where: { tokenHash },
    });
  }
}
