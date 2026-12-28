import { IsString, Length } from 'class-validator';
import { VerifyEmailDto } from './verify-email.dto.js';

export class ResetPasswordDto extends VerifyEmailDto {
  @IsString()
  @Length(8, 64)
  password: string;
}
