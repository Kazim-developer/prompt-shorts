import {
  IsEnum,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { SupportTicketCategory } from '../../generated/prisma/client.js';

export class CreateSupportTicketDto {
  @IsEnum(SupportTicketCategory)
  category: SupportTicketCategory;

  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  @MaxLength(150)
  subject: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  @MaxLength(5000)
  message: string;
}
