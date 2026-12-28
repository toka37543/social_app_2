import { IsEmail } from 'class-validator';
import { ToLowerCase } from '../../common/decorators/transform.decorators.js';

export class EmailDto {
  @ToLowerCase()
  @IsEmail()
  email: string;
}
