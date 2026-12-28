import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose from 'mongoose';
import { FollowStatus } from '../../common/enums.js';

@Schema({
  timestamps: { createdAt: 'created_at', updatedAt: false },
  versionKey: false,
})
export class Follow {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true })
  follower_id: mongoose.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true })
  following_id: mongoose.Types.ObjectId;

  @Prop({ type: String, enum: FollowStatus, required: true })
  status: FollowStatus;

  created_at: Date;
}

export const FollowSchema = SchemaFactory.createForClass(Follow);

// user can't follow the same user twice
FollowSchema.index({ follower_id: 1, following_id: 1 }, { unique: true });
FollowSchema.index({ following_id: 1, status: 1 });
