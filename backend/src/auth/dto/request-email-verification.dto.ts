import { IsEmail, IsNotEmpty, MaxLength } from 'class-validator';

export class RequestEmailVerificationDto {
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(254)
  email: string;
}
