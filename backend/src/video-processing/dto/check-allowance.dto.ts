import { IsInt, IsNumber, IsPositive, Max, MaxLength } from 'class-validator';

export class CheckAllowanceDto {
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @IsPositive()
  @Max(86400)
  durationSeconds: number;

  @IsInt()
  @IsPositive()
  fileSizeBytes: number;
}
