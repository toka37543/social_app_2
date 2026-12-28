import { IsBoolean, IsNotEmpty, IsString, Length } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  old_password: string;

  @IsString()
  @Length(8, 64)
  new_password: string;
}

export class PrivacyDto {
  @IsBoolean()
  is_private: boolean;
}
