import {
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import {
  ToLowerCase,
  Trim,
} from '../../common/decorators/transform.decorators.js';
import { Gender } from '../../common/enums.js';

export class RegisterDto {
  @ToLowerCase()
  @IsString()
  @Length(3, 20)
  @Matches(/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/, {
    message: 'username is invalid',
  })
  username: string;

  @Trim()
  @IsString()
  @Length(2, 30)
  first_name: string;

  @Trim()
  @IsString()
  @Length(2, 30)
  last_name: string;

  @ToLowerCase()
  @IsEmail()
  email: string;

  @IsString()
  @Length(8, 64)
  password: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @IsInt()
  @Min(16)
  @Max(100)
  age?: number;
}
