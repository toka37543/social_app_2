import { Body, Controller, Get, Patch } from '@nestjs/common';
import {
  CurrentUser,
  SessionId,
} from '../auth/decorators/current-user.decorator.js';
import { successResponse } from '../common/helpers.js';
import { ChangePasswordDto, PrivacyDto } from './dto/settings.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import type { UserDocument } from './schemas/user.schema.js';
import { UsersService } from './users.service.js';

// my profile and settings
@Controller('user')
export class ProfileController {
  constructor(private readonly usersService: UsersService) {}

  @Get('profile')
  getProfile(@CurrentUser() user: UserDocument) {
    return successResponse('success', user);
  }

  @Patch('profile')
  async updateProfile(
    @CurrentUser() user: UserDocument,
    @Body() body: UpdateProfileDto,
  ) {
    const result = await this.usersService.updateProfile(user, body);
    return successResponse('Profile updated successfully', result);
  }

  @Patch('password')
  async changePassword(
    @CurrentUser() user: UserDocument,
    @SessionId() sessionId: string,
    @Body() body: ChangePasswordDto,
  ) {
    await this.usersService.changePassword(user, sessionId, body);
    return successResponse('Password changed successfully');
  }

  @Patch('privacy')
  async changePrivacy(
    @CurrentUser() user: UserDocument,
    @Body() body: PrivacyDto,
  ) {
    const result = await this.usersService.changePrivacy(user, body.is_private);
    return successResponse('Privacy updated successfully', result);
  }
}
