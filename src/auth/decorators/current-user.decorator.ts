import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthRequest } from '../auth.guard.js';

export const CurrentUser = createParamDecorator(
  (_, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthRequest>().user,
);

export const SessionId = createParamDecorator(
  (_, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthRequest>().sessionId,
);
