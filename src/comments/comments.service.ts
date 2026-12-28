import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { PostsService } from '../posts/posts.service.js';
import { PUBLIC_FIELDS } from '../users/schemas/user.schema.js';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { Comment } from './schemas/comment.schema.js';

@Injectable()
export class CommentsService {
  constructor(
    @InjectModel(Comment.name) private readonly commentModel: Model<Comment>,
    private readonly postsService: PostsService,
  ) {}

  async create(user: UserDocument, postId: string, content: string) {
    const post = await this.postsService.getById(user, postId);
    return await this.commentModel.create({
      post_id: post._id,
      user_id: user._id,
      content,
    });
  }

  async getPostComments(
    user: UserDocument,
    postId: string,
    { page, limit }: PaginationDto,
  ) {
    const post = await this.postsService.getById(user, postId);
    const filter = { post_id: post._id };

    const [comments, total] = await Promise.all([
      this.commentModel
        .find(filter)
        .populate('user_id', PUBLIC_FIELDS)
        .sort({ created_at: 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      this.commentModel.countDocuments(filter),
    ]);
    return { comments, total, page, limit };
  }

  async getById(user: UserDocument, id: string) {
    const comment = await this.findComment(id);
    // check that the user can see the post
    await this.postsService.getById(user, comment.post_id.toString());
    return await comment.populate('user_id', PUBLIC_FIELDS);
  }

  async update(user: UserDocument, id: string, content: string) {
    const comment = await this.findComment(id);
    if (!comment.user_id.equals(user._id)) {
      throw new ForbiddenException(
        'You are not authorized to update this comment',
      );
    }

    comment.content = content;
    return await comment.save();
  }

  async delete(user: UserDocument, id: string) {
    const comment = await this.findComment(id);
    const post = await this.postsService.findPost(comment.post_id.toString());

    const isCommentOwner = comment.user_id.equals(user._id);
    const isPostOwner = post.user_id.equals(user._id);
    if (!isCommentOwner && !isPostOwner) {
      throw new ForbiddenException(
        'You are not authorized to delete this comment',
      );
    }

    await comment.deleteOne();
  }

  private async findComment(id: string) {
    const comment = await this.commentModel.findById(id);
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }
    return comment;
  }
}
