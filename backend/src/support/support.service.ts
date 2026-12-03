import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { CreateSupportTicketDto } from './dto/create-support-ticket.dto.js';

@Injectable()
export class SupportService {
  constructor(private readonly prisma: PrismaService) {}

  async createTicket(accountId: string, dto: CreateSupportTicketDto) {
    return this.prisma.supportTicket.create({
      data: {
        accountId,
        category: dto.category,
        subject: dto.subject.trim(),
        message: dto.message.trim(),
      },
      select: {
        id: true,
        category: true,
        subject: true,
        message: true,
        status: true,
        createdAt: true,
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
      },
    });
  }
}
