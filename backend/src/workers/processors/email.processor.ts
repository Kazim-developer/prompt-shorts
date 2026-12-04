import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { EmailService } from '../../email/email.service.js';

interface EmailJob {
  to: string;
  verificationUrl?: string;
  resetUrl?: string;

  accountEmail?: string;
  accountName?: string | null;
  ticketId?: string;
  category?: string;
  subject?: string;
  message?: string;
  replyMessage?: string;
  ticketSubject?: string;
  createdAt?: string;
}

@Processor('email', { concurrency: 5 })
export class EmailProcessor extends WorkerHost {
  constructor(private readonly emailService: EmailService) {
    super();
  }

  async process(job: Job<EmailJob>): Promise<void> {
    if (job.name === 'verification') {
      if (!job.data.verificationUrl) {
        throw new Error('Missing verification URL');
      }

      await this.emailService.sendVerificationEmail(
        job.data.to,
        job.data.verificationUrl,
      );

      return;
    }

    if (job.name === 'password-reset') {
      if (!job.data.resetUrl) {
        throw new Error('Missing password reset URL');
      }

      await this.emailService.sendPasswordResetEmail(
        job.data.to,
        job.data.resetUrl,
      );

      return;
    }

    if (job.name === 'support-ticket') {
      const {
        to,
        accountEmail,
        accountName,
        ticketId,
        category,
        subject,
        message,
        createdAt,
      } = job.data;

      if (
        !to ||
        !accountEmail ||
        !ticketId ||
        !category ||
        !subject ||
        !message ||
        !createdAt
      ) {
        throw new Error('Missing support ticket notification data');
      }

      await this.emailService.sendSupportTicketNotification({
        to,
        accountEmail,
        accountName,
        ticketId,
        category,
        subject,
        message,
        createdAt,
      });

      return;
    }

    if (job.name === 'support-ticket-reply') {
      const { to, ticketId, ticketSubject, replyMessage, createdAt } = job.data;

      if (!to || !ticketId || !ticketSubject || !replyMessage || !createdAt) {
        throw new Error('Missing support ticket reply email data');
      }

      await this.emailService.sendSupportTicketReplyEmail({
        to,
        ticketId,
        ticketSubject,
        replyMessage,
        createdAt,
      });

      return;
    }

    if (job.name === 'customer-support-reply') {
      const {
        to,
        accountEmail,
        accountName,
        ticketId,
        ticketSubject,
        replyMessage,
        createdAt,
      } = job.data;

      if (
        !to ||
        !accountEmail ||
        !ticketId ||
        !ticketSubject ||
        !replyMessage ||
        !createdAt
      ) {
        throw new Error('Missing customer support reply notification data');
      }

      await this.emailService.sendCustomerSupportReplyNotification({
        to,
        accountEmail,
        accountName: accountName ?? null,
        ticketId,
        ticketSubject,
        replyMessage,
        createdAt,
      });

      return;
    }

    throw new Error(`Unsupported email job: ${job.name}`);
  }
}
