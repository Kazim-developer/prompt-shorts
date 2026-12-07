import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

interface SupportTicketEmail {
  to: string;
  accountEmail: string;
  accountName?: string | null;
  ticketId: string;
  category: string;
  subject: string;
  message: string;
  createdAt: string;
}

interface SupportTicketReplyEmail {
  to: string;
  ticketId: string;
  ticketSubject: string;
  replyMessage: string;
  createdAt: string;
}

interface CustomerSupportReplyNotification {
  to: string;
  accountEmail: string;
  accountName: string | null;
  ticketId: string;
  ticketSubject: string;
  replyMessage: string;
  createdAt: string;
}

@Injectable()
export class EmailService {
  private readonly resend: Resend;
  private readonly fromEmail: string;
  private readonly supportFromEmail: string;

  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.getOrThrow<string>('RESEND_API_KEY');

    this.fromEmail = this.configService.getOrThrow<string>('NO_REPLY_EMAIL');

    this.supportFromEmail =
      this.configService.getOrThrow<string>('SUPPORT_FROM_EMAIL');

    this.resend = new Resend(apiKey);
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (char) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };

      return entities[char];
    });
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

  async sendSupportTicketNotification(
    ticket: SupportTicketEmail,
  ): Promise<void> {
    const accountName = this.escapeHtml(ticket.accountName || 'Not provided');
    const accountEmail = this.escapeHtml(ticket.accountEmail);
    const ticketId = this.escapeHtml(ticket.ticketId);
    const category = this.escapeHtml(ticket.category);
    const subject = this.escapeHtml(ticket.subject);
    const message = this.escapeHtml(ticket.message);
    const createdAt = this.escapeHtml(new Date(ticket.createdAt).toUTCString());

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #222;">
        <div style="padding: 24px; background-color: #6a4dff; color: #ffffff; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0;">New Support Ticket</h2>
          <p style="margin-bottom: 0;">A customer has submitted a support request.</p>
        </div>

        <div style="padding: 24px; border: 1px solid #e5e5e5; border-top: none;">
          <h3>Ticket Details</h3>

          <p><strong>Ticket ID:</strong> ${ticketId}</p>
          <p><strong>Category:</strong> ${category}</p>
          <p><strong>Subject:</strong> ${subject}</p>
          <p><strong>Submitted:</strong> ${createdAt}</p>

          <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;" />

          <h3>Customer Details</h3>
          <p><strong>Name:</strong> ${accountName}</p>
          <p><strong>Email:</strong> ${accountEmail}</p>

          <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;" />

          <h3>Customer Message</h3>
          <div style="padding: 16px; background-color: #f5f5f5; border-radius: 6px; white-space: pre-wrap; overflow-wrap: anywhere;">${message}</div>

          <p style="margin-top: 24px; color: #666; font-size: 13px;">
            Log in to your PromptShorts admin dashboard to manage this ticket.
          </p>
        </div>
      </div>
    `;

    await this.sendEmail(
      ticket.to,
      `New Support Ticket: ${ticket.subject}`,
      html,
    );
  }

  async sendSupportTicketReplyEmail(
    reply: SupportTicketReplyEmail,
  ): Promise<void> {
    const ticketId = this.escapeHtml(reply.ticketId);
    const ticketSubject = this.escapeHtml(reply.ticketSubject);
    const replyMessage = this.escapeHtml(reply.replyMessage);
    const createdAt = this.escapeHtml(new Date(reply.createdAt).toUTCString());

    const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #222;">
      <div style="padding: 24px; background-color: #6a4dff; color: #ffffff; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0;">Support Team Reply</h2>
        <p style="margin-bottom: 0;">Our team has responded to your support ticket.</p>
      </div>

      <div style="padding: 24px; border: 1px solid #e5e5e5; border-top: none;">
        <p><strong>Ticket ID:</strong> ${ticketId}</p>
        <p><strong>Subject:</strong> ${ticketSubject}</p>
        <p><strong>Replied:</strong> ${createdAt}</p>

        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;" />

        <h3>Our Reply</h3>
        <div style="padding: 16px; background-color: #f5f5f5; border-radius: 6px; white-space: pre-wrap; overflow-wrap: anywhere;">${replyMessage}</div>

        <p style="margin-top: 24px; color: #666; font-size: 13px;">
          Log in to your PromptShorts account to view your support ticket.
        </p>
      </div>
    </div>
  `;

    const { error } = await this.resend.emails.send({
      from: `PromptShorts Support <${this.supportFromEmail}>`,
      to: reply.to,
      subject: `Re: ${reply.ticketSubject}`,
      html,
    });

    if (error) {
      this.logger.error(
        `Support reply email delivery failed: ${error.message}`,
      );
      throw new InternalServerErrorException(
        'Failed to send support reply email',
      );
    }
  }

  async sendCustomerSupportReplyNotification(
    reply: CustomerSupportReplyNotification,
  ): Promise<void> {
    const accountEmail = this.escapeHtml(reply.accountEmail);
    const accountName = this.escapeHtml(reply.accountName || 'Not provided');
    const ticketId = this.escapeHtml(reply.ticketId);
    const ticketSubject = this.escapeHtml(reply.ticketSubject);
    const replyMessage = this.escapeHtml(reply.replyMessage);
    const createdAt = this.escapeHtml(new Date(reply.createdAt).toUTCString());

    const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #222;">
      <div style="padding: 24px; background-color: #6a4dff; color: #ffffff; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0;">Customer Replied to Support Ticket</h2>
      </div>

      <div style="padding: 24px; border: 1px solid #e5e5e5; border-top: none;">
        <p><strong>Ticket ID:</strong> ${ticketId}</p>
        <p><strong>Subject:</strong> ${ticketSubject}</p>
        <p><strong>Customer:</strong> ${accountName}</p>
        <p><strong>Email:</strong> ${accountEmail}</p>
        <p><strong>Replied:</strong> ${createdAt}</p>

        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;" />

        <h3>Customer Message</h3>
        <div style="padding: 16px; background-color: #f5f5f5; border-radius: 6px; white-space: pre-wrap; overflow-wrap: anywhere;">${replyMessage}</div>
      </div>
    </div>
  `;

    await this.sendEmail(
      reply.to,
      `Customer Reply: ${reply.ticketSubject}`,
      html,
    );
  }
}
