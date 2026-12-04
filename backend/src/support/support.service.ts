import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

import { PrismaService } from '../database/prisma.service.js';
import { CreateSupportTicketDto } from './dto/create-support-ticket.dto.js';
import { SupportTicketStatus } from '../generated/prisma/enums.js';

@Injectable()
export class SupportService {
  private readonly logger = new Logger(SupportService.name);
  private readonly supportEmail: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    @InjectQueue('email')
    private readonly emailQueue: Queue,
  ) {
    this.supportEmail = this.configService.getOrThrow<string>('SUPPORT_EMAIL');
  }

  async createTicket(accountId: string, dto: CreateSupportTicketDto) {
    const ticket = await this.prisma.supportTicket.create({
      data: {
        accountId,
        category: dto.category,
        subject: dto.subject.trim(),
        message: dto.message.trim(),
      },
      include: {
        account: {
          select: {
            email: true,
            name: true,
          },
        },
      },
    });

    try {
      await this.emailQueue.add(
        'support-ticket',
        {
          to: this.supportEmail,
          accountEmail: ticket.account.email,
          accountName: ticket.account.name,
          ticketId: ticket.id,
          category: ticket.category,
          subject: ticket.subject,
          message: ticket.message,
          createdAt: ticket.createdAt.toISOString(),
        },
        {
          attempts: 5,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: true,
          removeOnFail: false,
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to queue notification for support ticket ${ticket.id}`,
        error instanceof Error ? error.stack : String(error),
      );
    }

    return {
      id: ticket.id,
      category: ticket.category,
      subject: ticket.subject,
      message: ticket.message,
      status: ticket.status,
      createdAt: ticket.createdAt,
    };
  }

  async getAllTickets() {
    return this.prisma.supportTicket.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        account: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    });
  }

  async getTicketById(ticketId: string) {
    return this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        account: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        replies: {
          orderBy: { createdAt: 'asc' },
          include: {
            account: {
              select: {
                id: true,
                email: true,
                name: true,
                role: true,
              },
            },
          },
        },
      },
    });
  }

  async updateTicketStatus(ticketId: string, status: SupportTicketStatus) {
    return this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status },
      select: {
        id: true,
        status: true,
        updatedAt: true,
      },
    });
  }

  async replyToTicket(
    ticketId: string,
    adminAccountId: string,
    message: string,
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        account: {
          select: {
            email: true,
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }

    const reply = await this.prisma.supportTicketReply.create({
      data: {
        ticketId,
        accountId: adminAccountId,
        message: message.trim(),
      },
    });

    try {
      await this.emailQueue.add(
        'support-ticket-reply',
        {
          to: ticket.account.email,
          ticketId: ticket.id,
          ticketSubject: ticket.subject,
          replyMessage: reply.message,
          createdAt: reply.createdAt.toISOString(),
        },
        {
          attempts: 5,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: true,
          removeOnFail: false,
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to queue reply email for support ticket ${ticketId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }

    return reply;
  }

  async getTickets(accountId: string) {
    return this.prisma.supportTicket.findMany({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        category: true,
        subject: true,
        message: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        replies: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            message: true,
            createdAt: true,
            account: {
              select: {
                name: true,
                role: true,
              },
            },
          },
        },
      },
    });
  }

  async getCustomerTicketById(ticketId: string, accountId: string) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: {
        id: ticketId,
        accountId,
      },
      select: {
        id: true,
        category: true,
        subject: true,
        message: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        replies: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            message: true,
            createdAt: true,
            account: {
              select: {
                name: true,
                role: true,
              },
            },
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }

    return ticket;
  }

  async replyToCustomerTicket(
    ticketId: string,
    accountId: string,
    message: string,
  ) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: {
        id: ticketId,
        accountId,
      },
      include: {
        account: {
          select: {
            email: true,
            name: true,
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }

    if (ticket.status === SupportTicketStatus.CLOSED) {
      throw new ForbiddenException(
        'This support ticket is closed. Please create a new ticket if you need further assistance.',
      );
    }

    const reply = await this.prisma.supportTicketReply.create({
      data: {
        ticketId,
        accountId,
        message: message.trim(),
      },
    });

    try {
      await this.emailQueue.add(
        'customer-support-reply',
        {
          to: this.supportEmail,
          accountEmail: ticket.account.email,
          accountName: ticket.account.name,
          ticketId: ticket.id,
          ticketSubject: ticket.subject,
          replyMessage: reply.message,
          createdAt: reply.createdAt.toISOString(),
        },
        {
          attempts: 5,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: true,
          removeOnFail: false,
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to queue customer reply notification for support ticket ${ticketId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }

    return reply;
  }
}
