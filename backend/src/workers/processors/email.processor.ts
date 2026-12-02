import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { EmailService } from '../../email/email.service.js';

interface EmailJob {
  to: string;
  verificationUrl?: string;
  resetUrl?: string;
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

    throw new Error(`Unsupported email job: ${job.name}`);
  }
}
