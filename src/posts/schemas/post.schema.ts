import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose from 'mongoose';

@Schema({
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  versionKey: false,
})
export class Post {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true })
  user_id: mongoose.Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 2000 })
  content: string;

  created_at: Date;
  updated_at: Date;
}

export const PostSchema = SchemaFactory.createForClass(Post);

PostSchema.index({ user_id: 1, created_at: -1 });
