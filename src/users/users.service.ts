import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { QueryFilter } from 'mongoose';
import { AuthService } from '../auth/auth.service.js';
import { FollowStatus } from '../common/enums.js';
import {
  comparePasswords,
  escapeRegex,
  hashPassword,
} from '../common/helpers.js';
import { FollowsService } from '../follows/follows.service.js';
import { Follow } from '../follows/schemas/follow.schema.js';
import { SearchUsersDto } from './dto/search-users.dto.js';
import { ChangePasswordDto } from './dto/settings.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { PUBLIC_FIELDS, User } from './schemas/user.schema.js';
import type { UserDocument } from './schemas/user.schema.js';

const SUGGESTIONS_LIMIT = 10;

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Follow.name) private readonly followModel: Model<Follow>,
    private readonly followsService: FollowsService,
    private readonly authService: AuthService,
  ) {}

  async updateProfile(user: UserDocument, data: UpdateProfileDto) {
    // fields that are not sent come as undefined in the dto
    const changes = Object.entries(data).filter(
      ([, value]) => value !== undefined,
    );
    if (!changes.length) {
      throw new BadRequestException('Nothing to update');
    }

    if (data.username && data.username !== user.username) {
      if (await this.userModel.exists({ username: data.username })) {
        throw new ConflictException('Username already exists');
      }
    }

    user.set(Object.fromEntries(changes));
    return await user.save();
  }

  async changePassword(
    user: UserDocument,
    sessionId: string,
    data: ChangePasswordDto,
  ) {
    if (!user.password) {
      throw new BadRequestException('This account uses google sign in');
    }
    if (!(await comparePasswords(data.old_password, user.password))) {
      throw new BadRequestException('Old password is wrong');
    }

    user.password = await hashPassword(data.new_password);
    await user.save();

    // logout from the other devices
    await this.authService.logoutAll(user._id, sessionId);
  }

  async changePrivacy(user: UserDocument, isPrivate: boolean) {
    user.is_private = isPrivate;
    await user.save();

    // no need for requests when the profile is public
    if (!isPrivate) {
      await this.followModel.updateMany(
        { following_id: user._id, status: FollowStatus.pending },
        { status: FollowStatus.accepted },
      );
    }
    return user;
  }

  async getProfile(viewer: UserDocument, id: string) {
    const user = await this.followsService.findUser(id);
    const follow = await this.followModel.findOne({
      follower_id: viewer._id,
      following_id: user._id,
    });

    const profile = {
      _id: user.id as string,
      username: user.username,
      first_name: user.first_name,
      last_name: user.last_name,
      is_private: user.is_private,
      follow_status: follow?.status ?? null,
      ...(await this.followsService.count(user._id)),
    };

    if (!(await this.followsService.canView(viewer, user))) {
      return profile;
    }
    return {
      ...profile,
      bio: user.bio,
      gender: user.gender,
      age: user.age,
      created_at: user.created_at,
    };
  }

  async search(viewer: UserDocument, { q, page, limit }: SearchUsersDto) {
    const word = new RegExp(escapeRegex(q), 'i');
    const filter: QueryFilter<User> = {
      _id: { $ne: viewer._id },
      is_verified: true,
      $or: [{ username: word }, { first_name: word }, { last_name: word }],
    };

    const [users, total] = await Promise.all([
      this.userModel
        .find(filter)
        .select(PUBLIC_FIELDS)
        .sort({ username: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      this.userModel.countDocuments(filter),
    ]);
    return { users, total, page, limit };
  }

  async suggestions(viewer: UserDocument) {
    const follows = await this.followModel.find({ follower_id: viewer._id });
    const acceptedIds = follows
      .filter((follow) => follow.status === FollowStatus.accepted)
      .map((follow) => follow.following_id);
    const excludedIds = [
      viewer._id,
      ...follows.map((follow) => follow.following_id),
    ];

    // people followed by the users I follow
    const mutuals = await this.followModel.aggregate<{
      _id: Types.ObjectId;
      mutual_count: number;
    }>([
      {
        $match: {
          follower_id: { $in: acceptedIds },
          following_id: { $nin: excludedIds },
          status: FollowStatus.accepted,
        },
      },
      { $group: { _id: '$following_id', mutual_count: { $sum: 1 } } },
      { $sort: { mutual_count: -1, _id: 1 } },
      { $limit: SUGGESTIONS_LIMIT },
    ]);
    const mutualIds = mutuals.map((mutual) => mutual._id);
    const mutualUsers = await this.userModel
      .find({ _id: { $in: mutualIds } })
      .select(PUBLIC_FIELDS);

    // complete the list with the newest users
    const newUsers = await this.userModel
      .find({
        _id: { $nin: [...excludedIds, ...mutualIds] },
        is_verified: true,
      })
      .select(PUBLIC_FIELDS)
      .sort({ created_at: -1 })
      .limit(SUGGESTIONS_LIMIT);

    const suggestions = [
      ...mutuals.flatMap(({ _id, mutual_count }) => {
        const user = mutualUsers.find((user) => user._id.equals(_id));
        return user ? [{ ...user.toJSON(), mutual_count }] : [];
      }),
      ...newUsers.map((user) => ({ ...user.toJSON(), mutual_count: 0 })),
    ];
    return suggestions.slice(0, SUGGESTIONS_LIMIT);
  }
}
