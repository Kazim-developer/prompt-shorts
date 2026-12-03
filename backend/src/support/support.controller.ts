import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';

import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { SupportService } from './support.service.js';
import { CreateSupportTicketDto } from './dto/create-support-ticket.dto.js';

@Controller('support-tickets')
@UseGuards(AuthGuard)
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Post()
  async createTicket(
    @Body() dto: CreateSupportTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const ticket = await this.supportService.createTicket(
      request.user!.id,
      dto,
    );

    return {
      message: 'Support ticket submitted successfully',
      ticket,
    };
  }

  @Get()
  async getTickets(@Req() request: AuthenticatedRequest) {
    return this.supportService.getTickets(request.user!.id);
  }
}
