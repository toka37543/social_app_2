import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose from 'mongoose';
import { OtpType } from '../../common/enums.js';

@Schema({ versionKey: false })
export class Otp {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true })
  user_id: mongoose.Types.ObjectId;

  @Prop({ type: String, enum: OtpType, required: true })
  type: OtpType;

  // hashed
  @Prop({ required: true })
  code: string;

  @Prop({ default: 0 })
  attempts: number;

  @Prop({ required: true })
  requested_at: Date;

  @Prop({ required: true, expires: 0 })
  valid_until: Date;
}

export const OtpSchema = SchemaFactory.createForClass(Otp);

// one active code for each type
OtpSchema.index({ user_id: 1, type: 1 }, { unique: true });
