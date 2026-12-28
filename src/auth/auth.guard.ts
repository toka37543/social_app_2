import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { AuthService } from './auth.service.js';
import { IS_PUBLIC } from './decorators/public.decorator.js';

export interface AuthRequest extends Request {
  user: UserDocument;
  sessionId: string;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthRequest>();
    const [prefix, token] = request.headers.authorization?.split(' ') ?? [];
    if (prefix?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException('Authorization header is missing');
    }

    const { user, sessionId } = await this.authService.checkAccessToken(token);
    request.user = user;
    request.sessionId = sessionId;
    return true;
  }
}
