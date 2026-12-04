import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateSupportTicketReplyDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(5000)
  message: string;
}
