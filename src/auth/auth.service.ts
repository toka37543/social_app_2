import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, TokenExpiredError } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { OAuth2Client } from 'google-auth-library';
import { Model, Types } from 'mongoose';
import { randomBytes, randomUUID } from 'node:crypto';
import { OtpType, Provider } from '../common/enums.js';
import {
  addMinutes,
  comparePasswords,
  hashPassword,
} from '../common/helpers.js';
import { User } from '../users/schemas/user.schema.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { OtpService } from './otp.service.js';
import { Session } from './schemas/session.schema.js';

const REFRESH_DAYS = 7;

interface TokenPayload {
  id: string;
  session_id: string;
  refresh_id?: string;
}

@Injectable()
export class AuthService {
  private readonly googleClient = new OAuth2Client();
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private readonly googleClientId?: string;

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Session.name) private readonly sessionModel: Model<Session>,
    private readonly otpService: OtpService,
    private readonly jwtService: JwtService,
    config: ConfigService,
  ) {
    this.accessSecret = config.getOrThrow('JWT_ACCESS_SECRET');
    this.refreshSecret = config.getOrThrow('JWT_REFRESH_SECRET');
    this.googleClientId = config.get('GOOGLE_CLIENT_ID');
  }

  async register(data: RegisterDto) {
    const checkIsExists = await this.userModel.findOne({
      $or: [{ email: data.email }, { username: data.username }],
    });
    if (checkIsExists) {
      throw new ConflictException('Email or username already exists');
    }

    const user = await this.userModel.create({
      ...data,
      password: await hashPassword(data.password),
    });
    await this.otpService.send(user, OtpType.verifyEmail);
    return user;
  }

  async resendOtp(email: string) {
    const user = await this.findByEmail(email);
    if (user.is_verified) {
      throw new BadRequestException('Email is already verified');
    }
    await this.otpService.send(user, OtpType.verifyEmail);
  }

  async verifyEmail(data: VerifyEmailDto) {
    const user = await this.findByEmail(data.email);
    if (user.is_verified) {
      throw new BadRequestException('Email is already verified');
    }

    await this.otpService.check(user, OtpType.verifyEmail, data.otp);
    user.is_verified = true;
    await user.save();
  }

  async login(data: LoginDto) {
    const user = await this.userModel.findOne({ email: data.email });
    if (
      !user?.password ||
      !(await comparePasswords(data.password, user.password))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.is_verified) {
      throw new ForbiddenException('Please verify your email first');
    }

    const tokens = await this.createSession(user._id);
    return { ...tokens, user };
  }

  async googleLogin(idToken: string) {
    const payload = await this.verifyGoogleToken(idToken);
    let user = await this.userModel.findOne({ google_id: payload.sub });

    if (!user) {
      // email registered before with a password
      if (await this.userModel.exists({ email: payload.email })) {
        throw new ConflictException(
          'Email already exists, please login with your password',
        );
      }

      user = await this.userModel.create({
        username: `user_${randomBytes(6).toString('hex')}`,
        first_name: payload.first_name,
        last_name: payload.last_name,
        email: payload.email,
        google_id: payload.sub,
        provider: Provider.google,
        is_verified: true,
      });
    }

    const tokens = await this.createSession(user._id);
    return { ...tokens, user };
  }

  async checkAccessToken(token: string) {
    const payload = await this.verifyToken(token, this.accessSecret);

    const session = await this.sessionModel.findOne({
      _id: payload.session_id,
      revoked: false,
      expires_at: { $gt: new Date() },
    });
    if (!session) {
      throw new UnauthorizedException('Session is expired or revoked');
    }

    const user = await this.userModel.findById(payload.id);
    if (!user) {
      throw new UnauthorizedException('User does not exist');
    }
    return { user, sessionId: session._id.toString() };
  }

  async refreshToken(token: string) {
    const payload = await this.verifyToken(token, this.refreshSecret);
    const newRefreshId = randomUUID();

    // the old refresh token stops working once we change refresh_id
    const session = await this.sessionModel.findOneAndUpdate(
      {
        _id: payload.session_id,
        refresh_id: payload.refresh_id,
        revoked: false,
        expires_at: { $gt: new Date() },
      },
      {
        refresh_id: newRefreshId,
        expires_at: addMinutes(REFRESH_DAYS * 24 * 60),
      },
    );

    if (!session) {
      // old token used again, maybe it is stolen so close the session
      await this.logout(payload.session_id);
      throw new UnauthorizedException('Refresh token is invalid or revoked');
    }

    return await this.createTokens(
      payload.id,
      payload.session_id,
      newRefreshId,
    );
  }

  async logout(sessionId: string) {
    await this.sessionModel.updateOne({ _id: sessionId }, { revoked: true });
  }

  async logoutAll(userId: Types.ObjectId, exceptSessionId?: string) {
    await this.sessionModel.updateMany(
      {
        user_id: userId,
        ...(exceptSessionId && { _id: { $ne: exceptSessionId } }),
      },
      { revoked: true },
    );
  }

  async forgetPassword(email: string) {
    const user = await this.findByEmail(email);
    if (user.provider === Provider.google) {
      throw new BadRequestException('This account uses google sign in');
    }
    await this.otpService.send(user, OtpType.resetPassword);
  }

  async resetPassword(data: ResetPasswordDto) {
    const user = await this.findByEmail(data.email);
    await this.otpService.check(user, OtpType.resetPassword, data.otp);

    user.password = await hashPassword(data.password);
    await user.save();
    await this.logoutAll(user._id);
  }

  private async findByEmail(email: string) {
    const user = await this.userModel.findOne({ email });
    if (!user) {
      throw new NotFoundException('Email does not exist');
    }
    return user;
  }

  private async createSession(userId: Types.ObjectId) {
    const session = await this.sessionModel.create({
      user_id: userId,
      refresh_id: randomUUID(),
      expires_at: addMinutes(REFRESH_DAYS * 24 * 60),
    });
    return await this.createTokens(
      userId.toString(),
      session._id.toString(),
      session.refresh_id,
    );
  }

  private async createTokens(
    id: string,
    session_id: string,
    refresh_id: string,
  ) {
    return {
      access_token: await this.jwtService.signAsync(
        { id, session_id },
        { secret: this.accessSecret, expiresIn: '15m' },
      ),
      refresh_token: await this.jwtService.signAsync(
        { id, session_id, refresh_id },
        { secret: this.refreshSecret, expiresIn: `${REFRESH_DAYS}d` },
      ),
    };
  }

  private async verifyToken(token: string, secret: string) {
    try {
      return await this.jwtService.verifyAsync<TokenPayload>(token, { secret });
    } catch (error) {
      throw new UnauthorizedException(
        error instanceof TokenExpiredError
          ? 'Token is expired'
          : 'Token is invalid',
      );
    }
  }

  private async verifyGoogleToken(idToken: string) {
    if (!this.googleClientId) {
      throw new ServiceUnavailableException('Google sign in is not configured');
    }

    const ticket = await this.googleClient
      .verifyIdToken({ idToken, audience: this.googleClientId })
      .catch(() => {
        throw new UnauthorizedException('Google token is invalid');
      });

    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) {
      throw new UnauthorizedException('Google email is not verified');
    }
    return {
      sub: payload.sub,
      email: payload.email.toLowerCase(),
      first_name: payload.given_name || payload.name || 'User',
      last_name: payload.family_name ?? '',
    };
  }
}
