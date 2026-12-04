import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { SupportService } from './support.service.js';
import { CreateSupportTicketDto } from './dto/create-support-ticket.dto.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { UpdateSupportTicketStatusDto } from './dto/update-support-ticket-status.dto.js';
import { CreateSupportTicketReplyDto } from './dto/create-support-ticket-reply.dto.js';

@Controller('support-tickets')
@UseGuards(AuthGuard)
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get('admin')
  @UseGuards(AuthGuard, AdminGuard)
  async getAllTickets() {
    return this.supportService.getAllTickets();
  }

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

  @Get('admin/:ticketId')
  @UseGuards(AuthGuard, AdminGuard)
  async getTicketById(@Param('ticketId') ticketId: string) {
    return this.supportService.getTicketById(ticketId);
  }

  @Patch('admin/:ticketId/status')
  @UseGuards(AuthGuard, AdminGuard)
  async updateTicketStatus(
    @Param('ticketId') ticketId: string,
    @Body() dto: UpdateSupportTicketStatusDto,
  ) {
    return this.supportService.updateTicketStatus(ticketId, dto.status);
  }

  @Post('admin/:ticketId/replies')
  @UseGuards(AuthGuard, AdminGuard)
  async replyToTicket(
    @Param('ticketId') ticketId: string,
    @Body() dto: CreateSupportTicketReplyDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.supportService.replyToTicket(
      ticketId,
      request.user!.id,
      dto.message,
    );
  }

  @Get(':ticketId')
  async getCustomerTicketById(
    @Param('ticketId') ticketId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.supportService.getCustomerTicketById(
      ticketId,
      request.user!.id,
    );
  }

  @Post(':ticketId/replies')
  async replyToCustomerTicket(
    @Param('ticketId') ticketId: string,
    @Body() dto: CreateSupportTicketReplyDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.supportService.replyToCustomerTicket(
      ticketId,
      request.user!.id,
      dto.message,
    );
  }
}
