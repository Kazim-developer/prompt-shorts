import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../database/prisma.service.js';
import { CreateSupportTicketDto } from './dto/create-support-ticket.dto.js';
import { SupportTicketStatus } from '../generated/prisma/enums.js';

@Injectable()
export class SupportService {
  constructor(private readonly prisma: PrismaService) {}

  async createTicket(accountId: string, dto: CreateSupportTicketDto) {
    const ticket = await this.prisma.supportTicket.create({
      data: {
        accountId,
        category: dto.category,
        subject: dto.subject.trim(),
        message: dto.message.trim(),
      },
    });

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
      select: { id: true },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }

    return this.prisma.supportTicketReply.create({
      data: {
        ticketId,
        accountId: adminAccountId,
        message: message.trim(),
      },
    });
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
      select: {
        id: true,
        status: true,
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

    return this.prisma.supportTicketReply.create({
      data: {
        ticketId,
        accountId,
        message: message.trim(),
      },
    });
  }
}
