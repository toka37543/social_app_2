import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose from 'mongoose';

@Schema({ versionKey: false })
export class Session {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  user_id: mongoose.Types.ObjectId;

  // id of the last refresh token, any older one is not accepted
  @Prop({ required: true })
  refresh_id: string;

  @Prop({ default: false })
  revoked: boolean;

  // mongo removes the session after this date
  @Prop({ required: true, expires: 0 })
  expires_at: Date;
}

export const SessionSchema = SchemaFactory.createForClass(Session);
