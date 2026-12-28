import { Matches } from 'class-validator';
import { EmailDto } from './email.dto.js';

export class VerifyEmailDto extends EmailDto {
  @Matches(/^\d{6}$/, { message: 'otp must be 6 digits' })
  otp: string;
}
