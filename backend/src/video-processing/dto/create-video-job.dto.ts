import {
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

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

  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  durationSeconds: number;
}
