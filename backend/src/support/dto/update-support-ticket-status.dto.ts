import { IsEnum } from 'class-validator';

import { SupportTicketStatus } from '../../generated/prisma/client.js';

export class UpdateSupportTicketStatusDto {
  @IsEnum(SupportTicketStatus)
  status: SupportTicketStatus;
}
