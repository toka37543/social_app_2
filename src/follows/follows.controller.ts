import {
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { IsObjectIdPipe } from '@nestjs/mongoose';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { FollowStatus } from '../common/enums.js';
import { successResponse } from '../common/helpers.js';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { FollowsService } from './follows.service.js';

@Controller()
export class FollowsController {
  constructor(private readonly followsService: FollowsService) {}

  @Post('users/:id/follow')
  async follow(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
  ) {
    const follow = await this.followsService.follow(user, id);
    const message =
      follow.status === FollowStatus.pending
        ? 'Follow request sent successfully'
        : 'User followed successfully';
    return successResponse(message, follow);
  }

  @Delete('users/:id/follow')
  async unfollow(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
  ) {
    await this.followsService.unfollow(user, id);
    return successResponse('User unfollowed successfully');
  }

  @Get('users/:id/followers')
  async getFollowers(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
    @Query() query: PaginationDto,
  ) {
    const users = await this.followsService.getFollowers(user, id, query);
    return successResponse('success', users);
  }

  @Get('users/:id/following')
  async getFollowing(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
    @Query() query: PaginationDto,
  ) {
    const users = await this.followsService.getFollowing(user, id, query);
    return successResponse('success', users);
  }

  @Get('user/follow-requests')
  async getRequests(
    @CurrentUser() user: UserDocument,
    @Query() query: PaginationDto,
  ) {
    const requests = await this.followsService.getRequests(user, query);
    return successResponse('success', requests);
  }

  @Patch('user/follow-requests/:id')
  async acceptRequest(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
  ) {
    const request = await this.followsService.acceptRequest(user, id);
    return successResponse('Follow request accepted', request);
  }

  @Delete('user/follow-requests/:id')
  async rejectRequest(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
  ) {
    await this.followsService.rejectRequest(user, id);
    return successResponse('Follow request rejected');
  }
}
