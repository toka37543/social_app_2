import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OtpType } from '../common/enums.js';
import {
  addMinutes,
  comparePasswords,
  generateOtp,
  hashPassword,
} from '../common/helpers.js';
import { MailService } from '../mail/mail.service.js';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { Otp } from './schemas/otp.schema.js';

const OTP_MINUTES = 10;
const MAX_ATTEMPTS = 5;

const SUBJECTS = {
  [OtpType.verifyEmail]: 'Verify your email',
  [OtpType.resetPassword]: 'Reset your password',
};

@Injectable()
export class OtpService {
  constructor(
    @InjectModel(Otp.name) private readonly otpModel: Model<Otp>,
    private readonly mailService: MailService,
  ) {}

  async send(user: UserDocument, type: OtpType) {
    const lastOtp = await this.otpModel.findOne({ user_id: user._id, type });

    // user must wait 1 minute before asking for a new code
    if (lastOtp && lastOtp.requested_at > addMinutes(-1)) {
      throw new HttpException(
        'Please wait a minute before requesting a new code',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const code = generateOtp();
    await this.otpModel.updateOne(
      { user_id: user._id, type },
      {
        code: await hashPassword(code),
        attempts: 0,
        requested_at: new Date(),
        valid_until: addMinutes(OTP_MINUTES),
      },
      { upsert: true },
    );

    await this.mailService.send(
      user.email,
      SUBJECTS[type],
      `<p>Hi ${user.username},</p><p>Your code is <b>${code}</b>, it is valid for ${OTP_MINUTES} minutes.</p>`,
    );
  }

  async check(user: UserDocument, type: OtpType, code: string) {
    // count the attempt before comparing the code
    const otp = await this.otpModel.findOneAndUpdate(
      {
        user_id: user._id,
        type,
        attempts: { $lt: MAX_ATTEMPTS },
        valid_until: { $gt: new Date() },
      },
      { $inc: { attempts: 1 } },
    );

    if (!otp || !(await comparePasswords(code, otp.code))) {
      throw new BadRequestException('OTP is invalid or expired');
    }

    // the code can be used only once
    const { deletedCount } = await this.otpModel.deleteOne({
      _id: otp._id,
      code: otp.code,
    });
    if (!deletedCount) {
      throw new BadRequestException('OTP is invalid or expired');
    }
  }
}
