import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateVideoJobDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  sourceKey: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  originalFileName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  prompt: string;
}
