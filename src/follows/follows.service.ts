import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { FollowStatus } from '../common/enums.js';
import { PUBLIC_FIELDS, User } from '../users/schemas/user.schema.js';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { Follow } from './schemas/follow.schema.js';

@Injectable()
export class FollowsService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Follow.name) private readonly followModel: Model<Follow>,
  ) {}

  async findUser(id: string) {
    const user = await this.userModel.findOne({ _id: id, is_verified: true });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  // public profile, or private profile that I follow, or my own profile
  async canView(viewer: UserDocument, owner: UserDocument): Promise<boolean> {
    if (!owner.is_private || viewer._id.equals(owner._id)) {
      return true;
    }
    const follow = await this.followModel.exists({
      follower_id: viewer._id,
      following_id: owner._id,
      status: FollowStatus.accepted,
    });
    return Boolean(follow);
  }

  async follow(user: UserDocument, targetId: string) {
    const target = await this.findUser(targetId);
    if (user._id.equals(target._id)) {
      throw new BadRequestException("You can't follow yourself");
    }

    const checkFollow = await this.followModel.findOne({
      follower_id: user._id,
      following_id: target._id,
    });
    if (checkFollow) {
      throw new ConflictException(
        checkFollow.status === FollowStatus.pending
          ? 'Follow request is already sent'
          : 'You already follow this user',
      );
    }

    // private profiles must accept the request first
    return await this.followModel.create({
      follower_id: user._id,
      following_id: target._id,
      status: target.is_private ? FollowStatus.pending : FollowStatus.accepted,
    });
  }

  // also used to cancel a pending request
  async unfollow(user: UserDocument, targetId: string) {
    const { deletedCount } = await this.followModel.deleteOne({
      follower_id: user._id,
      following_id: targetId,
    });
    if (!deletedCount) {
      throw new NotFoundException("You don't follow this user");
    }
  }

  async getRequests(user: UserDocument, { page, limit }: PaginationDto) {
    return await this.followModel
      .find({ following_id: user._id, status: FollowStatus.pending })
      .populate('follower_id', PUBLIC_FIELDS)
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
  }

  async acceptRequest(user: UserDocument, requestId: string) {
    const request = await this.followModel.findOneAndUpdate(
      {
        _id: requestId,
        following_id: user._id,
        status: FollowStatus.pending,
      },
      { status: FollowStatus.accepted },
      { returnDocument: 'after' },
    );
    if (!request) {
      throw new NotFoundException('Follow request not found');
    }
    return request;
  }

  async rejectRequest(user: UserDocument, requestId: string) {
    const { deletedCount } = await this.followModel.deleteOne({
      _id: requestId,
      following_id: user._id,
      status: FollowStatus.pending,
    });
    if (!deletedCount) {
      throw new NotFoundException('Follow request not found');
    }
  }

  async getFollowers(
    viewer: UserDocument,
    userId: string,
    { page, limit }: PaginationDto,
  ) {
    const user = await this.findVisibleUser(viewer, userId);
    const follows = await this.followModel
      .find({ following_id: user._id, status: FollowStatus.accepted })
      .populate('follower_id', PUBLIC_FIELDS)
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    return follows.map((follow) => follow.follower_id);
  }

  async getFollowing(
    viewer: UserDocument,
    userId: string,
    { page, limit }: PaginationDto,
  ) {
    const user = await this.findVisibleUser(viewer, userId);
    const follows = await this.followModel
      .find({ follower_id: user._id, status: FollowStatus.accepted })
      .populate('following_id', PUBLIC_FIELDS)
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    return follows.map((follow) => follow.following_id);
  }

  async count(userId: Types.ObjectId) {
    const status = FollowStatus.accepted;
    const [followers_count, following_count] = await Promise.all([
      this.followModel.countDocuments({ following_id: userId, status }),
      this.followModel.countDocuments({ follower_id: userId, status }),
    ]);
    return { followers_count, following_count };
  }

  private async findVisibleUser(viewer: UserDocument, userId: string) {
    const user = await this.findUser(userId);
    if (!(await this.canView(viewer, user))) {
      throw new ForbiddenException('This profile is private');
    }
    return user;
  }
}
