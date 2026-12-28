import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { successResponse } from '../common/helpers.js';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { AuthService } from './auth.service.js';
import { CurrentUser, SessionId } from './decorators/current-user.decorator.js';
import { Public } from './decorators/public.decorator.js';
import { EmailDto } from './dto/email.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { GoogleLoginDto, RefreshTokenDto } from './dto/token.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  async register(@Body() body: RegisterDto) {
    const user = await this.authService.register(body);
    return successResponse(
      'User created successfully, check your email for the code',
      user,
    );
  }

  @Public()
  @Post('resend-otp')
  @HttpCode(200)
  async resendOtp(@Body() body: EmailDto) {
    await this.authService.resendOtp(body.email);
    return successResponse('Code sent successfully');
  }

  @Public()
  @Post('verify-email')
  @HttpCode(200)
  async verifyEmail(@Body() body: VerifyEmailDto) {
    await this.authService.verifyEmail(body);
    return successResponse('Email verified successfully');
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body() body: LoginDto) {
    const result = await this.authService.login(body);
    return successResponse('User logged in successfully', result);
  }

  @Public()
  @Post('google')
  @HttpCode(200)
  async googleLogin(@Body() body: GoogleLoginDto) {
    const result = await this.authService.googleLogin(body.id_token);
    return successResponse('User logged in successfully', result);
  }

  @Public()
  @Post('refresh-token')
  @HttpCode(200)
  async refreshToken(@Body() body: RefreshTokenDto) {
    const tokens = await this.authService.refreshToken(body.refresh_token);
    return successResponse('Token refreshed successfully', tokens);
  }

  @Public()
  @Post('forget-password')
  @HttpCode(200)
  async forgetPassword(@Body() body: EmailDto) {
    await this.authService.forgetPassword(body.email);
    return successResponse('Code sent successfully');
  }

  @Public()
  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(@Body() body: ResetPasswordDto) {
    await this.authService.resetPassword(body);
    return successResponse('Password changed successfully');
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@SessionId() sessionId: string) {
    await this.authService.logout(sessionId);
    return successResponse('Logged out successfully');
  }

  @Post('logout-all')
  @HttpCode(200)
  async logoutAll(@CurrentUser() user: UserDocument) {
    await this.authService.logoutAll(user._id);
    return successResponse('Logged out from all devices');
  }
}
