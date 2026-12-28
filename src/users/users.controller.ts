import { Controller, Get, Param, Query } from '@nestjs/common';
import { IsObjectIdPipe } from '@nestjs/mongoose';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { successResponse } from '../common/helpers.js';
import { SearchUsersDto } from './dto/search-users.dto.js';
import type { UserDocument } from './schemas/user.schema.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('search')
  async search(
    @CurrentUser() user: UserDocument,
    @Query() query: SearchUsersDto,
  ) {
    const result = await this.usersService.search(user, query);
    return successResponse('success', result);
  }

  @Get('suggestions')
  async suggestions(@CurrentUser() user: UserDocument) {
    const users = await this.usersService.suggestions(user);
    return successResponse('success', users);
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
  ) {
    const profile = await this.usersService.getProfile(user, id);
    return successResponse('success', profile);
  }
}
