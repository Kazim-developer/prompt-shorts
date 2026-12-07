import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private readonly resend: Resend;
  private readonly fromEmail: string;

  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.getOrThrow<string>('RESEND_API_KEY');

    this.fromEmail = this.configService.getOrThrow<string>('NO_REPLY_EMAIL');

    this.resend = new Resend(apiKey);
  }

  async sendEmail(to: string, subject: string, html: string): Promise<void> {
    const { error } = await this.resend.emails.send({
      from: `PromptShorts <${this.fromEmail}>`,
      to,
      subject,
      html,
    });

    if (error) {
      this.logger.error(`Email delivery failed: ${error.message}`);
      throw new InternalServerErrorException('Failed to send email');
    }
  }

  async sendVerificationEmail(
    to: string,
    verificationUrl: string,
  ): Promise<void> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Verify your email address</h2>
        <p>Welcome to PromptShorts!</p>
        <p>Please verify your email address by clicking the button below.</p>
        <a
          href="${verificationUrl}"
          style="display: inline-block; padding: 12px 24px; background-color: #6a4dff; color: #ffffff; text-decoration: none; border-radius: 6px;"
        >
          Verify Email
        </a>
        <p>If you didn't create a PromptShorts account, you can ignore this email.</p>
      </div>
    `;

    await this.sendEmail(to, 'Verify your PromptShorts email', html);
  }

  async sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Reset your password</h2>
        <p>We received a request to reset your PromptShorts password.</p>
        <p>Click the button below to choose a new password.</p>
        <a
          href="${resetUrl}"
          style="display: inline-block; padding: 12px 24px; background-color: #6a4dff; color: #ffffff; text-decoration: none; border-radius: 6px;"
        >
          Reset Password
        </a>
        <p>This link can only be used once and will expire after 1 hour.</p>
        <p>If you didn't request a password reset, you can ignore this email.</p>
      </div>
    `;

    await this.sendEmail(to, 'Reset your PromptShorts password', html);
  }
}
