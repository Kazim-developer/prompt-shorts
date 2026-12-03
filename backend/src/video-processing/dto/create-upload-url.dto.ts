import {
  IsInt,
  IsNumber,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Matches,
} from 'class-validator';

export class CreateUploadUrlDto {
  @IsString()
  @MaxLength(255)
  @Matches(/\.(mp4|mov|webm|mkv|m4v|avi)$/i)
  fileName: string;

  @IsString()
  @MaxLength(100)
  @Matches(/^video\/[a-zA-Z0-9.+-]+$/)
  contentType: string;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @IsPositive()
  @Max(86400)
  durationSeconds: number;

  @IsInt()
  @IsPositive()
  fileSizeBytes: number;
}
