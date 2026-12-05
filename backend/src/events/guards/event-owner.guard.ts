import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthUser } from '../../common/types/auth-user';
import { EventOwnershipService } from '../event-ownership.service';

/**
 * Route guard for any handler with an `:eventId` param.
 * Resolves the event for the CURRENT user and stores it on `request.ownedEvent`
 * (read it with the @OwnedEvent() decorator). Must run after JwtAuthGuard,
 * which is global, so `request.user` is always populated here.
 */
@Injectable()
export class EventOwnerGuard implements CanActivate {
  constructor(private readonly ownership: EventOwnershipService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const user = req.user as AuthUser;
    req.ownedEvent = await this.ownership.findOwnedEventOrThrow(req.params.eventId, user.id);
    return true;
  }
}
