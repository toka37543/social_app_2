import {
  Body,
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
import { successResponse } from '../common/helpers.js';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { CommentsService } from './comments.service.js';
import { CommentDto } from './dto/comment.dto.js';

@Controller()
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post('posts/:id/comments')
  async create(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
    @Body() body: CommentDto,
  ) {
    const comment = await this.commentsService.create(user, id, body.content);
    return successResponse('Comment created successfully', comment);
  }

  @Get('posts/:id/comments')
  async getPostComments(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
    @Query() query: PaginationDto,
  ) {
    const result = await this.commentsService.getPostComments(user, id, query);
    return successResponse('success', result);
  }

  @Get('comments/:id')
  async getById(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
  ) {
    const comment = await this.commentsService.getById(user, id);
    return successResponse('success', comment);
  }

  @Patch('comments/:id')
  async update(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
    @Body() body: CommentDto,
  ) {
    const comment = await this.commentsService.update(user, id, body.content);
    return successResponse('Comment updated successfully', comment);
  }

  @Delete('comments/:id')
  async delete(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
  ) {
    await this.commentsService.delete(user, id);
    return successResponse('Comment deleted successfully');
  }
}
