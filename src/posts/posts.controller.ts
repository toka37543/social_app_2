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
import { PostDto } from './dto/post.dto.js';
import { PostsService } from './posts.service.js';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  async create(@CurrentUser() user: UserDocument, @Body() body: PostDto) {
    const post = await this.postsService.create(user, body.content);
    return successResponse('Post created successfully', post);
  }

  @Get()
  async getAll(
    @CurrentUser() user: UserDocument,
    @Query() query: PaginationDto,
  ) {
    const result = await this.postsService.getMyPosts(user, query);
    return successResponse('success', result);
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
  ) {
    const post = await this.postsService.getById(user, id);
    return successResponse('success', post);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
    @Body() body: PostDto,
  ) {
    const post = await this.postsService.update(user, id, body.content);
    return successResponse('Post updated successfully', post);
  }

  @Delete(':id')
  async delete(
    @CurrentUser() user: UserDocument,
    @Param('id', IsObjectIdPipe) id: string,
  ) {
    await this.postsService.delete(user, id);
    return successResponse('Post deleted successfully');
  }
}
