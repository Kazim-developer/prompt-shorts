import { IsNotEmpty, IsString } from 'class-validator';

export class PasswordResetInfoDto {
  @IsString()
  @IsNotEmpty()
  token: string;
}
