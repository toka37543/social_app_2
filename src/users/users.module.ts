import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { FollowsModule } from '../follows/follows.module.js';
import { Follow, FollowSchema } from '../follows/schemas/follow.schema.js';
import { ProfileController } from './profile.controller.js';
import { User, UserSchema } from './schemas/user.schema.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Follow.name, schema: FollowSchema },
    ]),
    AuthModule,
    FollowsModule,
  ],
  controllers: [ProfileController, UsersController],
  providers: [UsersService],
})
export class UsersModule {}
