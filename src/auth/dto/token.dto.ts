import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refresh_token: string;
}

export class GoogleLoginDto {
  @IsString()
  @IsNotEmpty()
  id_token: string;
}
