import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsString, MaxLength } from 'class-validator';
import { RegisterDto } from '../../auth/dto/register.dto.js';
import { Trim } from '../../common/decorators/transform.decorators.js';

class ProfileDto extends OmitType(RegisterDto, ['email', 'password']) {
  @Trim()
  @IsString()
  @MaxLength(200)
  bio: string;
}

// all fields are optional but null is not accepted
export class UpdateProfileDto extends PartialType(ProfileDto, {
  skipNullProperties: false,
}) {}
