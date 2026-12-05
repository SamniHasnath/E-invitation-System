import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Event } from '@prisma/client';

/** The event already verified as belonging to the current user by EventOwnerGuard. */
export const OwnedEvent = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): Event => ctx.switchToHttp().getRequest().ownedEvent,
);
