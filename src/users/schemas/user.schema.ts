import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';
import { Gender, Provider } from '../../common/enums.js';

export type UserDocument = HydratedDocument<User>;

@Schema({
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  versionKey: false,
  toJSON: {
    // never send these fields in the response
    transform: (doc, ret: Record<string, any>) => {
      delete ret.password;
      delete ret.google_id;
      return ret;
    },
  },
})
export class User {
  @Prop({ required: true, unique: true, trim: true })
  username: string;

  @Prop({ required: true, trim: true })
  first_name: string;

  @Prop({ trim: true, default: '' })
  last_name: string;

  @Prop({ required: true, unique: true, trim: true })
  email: string;

  // google users don't have a password
  @Prop()
  password?: string;

  @Prop()
  google_id?: string;

  @Prop({ type: String, enum: Provider, default: Provider.system })
  provider: Provider;

  @Prop({ type: String, enum: Gender })
  gender?: Gender;

  @Prop()
  age?: number;

  @Prop({ default: '' })
  bio: string;

  @Prop({ default: false })
  is_verified: boolean;

  @Prop({ default: false })
  is_private: boolean;

  created_at: Date;
  updated_at: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

// what other users can see
export const PUBLIC_FIELDS = 'username first_name last_name is_private';
