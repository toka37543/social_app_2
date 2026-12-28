import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Comment } from '../comments/schemas/comment.schema.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { FollowsService } from '../follows/follows.service.js';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { Post } from './schemas/post.schema.js';

@Injectable()
export class PostsService {
  constructor(
    @InjectModel(Post.name) private readonly postModel: Model<Post>,
    @InjectModel(Comment.name) private readonly commentModel: Model<Comment>,
    private readonly followsService: FollowsService,
  ) {}

  async create(user: UserDocument, content: string) {
    return await this.postModel.create({ user_id: user._id, content });
  }

  async getMyPosts(user: UserDocument, { page, limit }: PaginationDto) {
    const filter = { user_id: user._id };
    const [posts, total] = await Promise.all([
      this.postModel
        .find(filter)
        .sort({ created_at: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      this.postModel.countDocuments(filter),
    ]);
    return { posts, total, page, limit };
  }

  async getById(viewer: UserDocument, id: string) {
    const post = await this.findPost(id);
    const owner = await this.followsService.findUser(post.user_id.toString());

    // posts of private profiles are only for the followers
    if (!(await this.followsService.canView(viewer, owner))) {
      throw new ForbiddenException('This profile is private');
    }
    return post;
  }

  async update(user: UserDocument, id: string, content: string) {
    const post = await this.findPost(id);
    if (!post.user_id.equals(user._id)) {
      throw new ForbiddenException(
        'You are not authorized to update this post',
      );
    }

    post.content = content;
    return await post.save();
  }

  async delete(user: UserDocument, id: string) {
    const post = await this.findPost(id);
    if (!post.user_id.equals(user._id)) {
      throw new ForbiddenException(
        'You are not authorized to delete this post',
      );
    }

    await post.deleteOne();
    await this.commentModel.deleteMany({ post_id: post._id });
  }

  async findPost(id: string) {
    const post = await this.postModel.findById(id);
    if (!post) {
      throw new NotFoundException('Post not found');
    }
    return post;
  }
}
