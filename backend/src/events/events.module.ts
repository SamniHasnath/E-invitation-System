import { Module } from '@nestjs/common';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { EventOwnershipService } from './event-ownership.service';
import { EventOwnerGuard } from './guards/event-owner.guard';
import { InviteLinkService } from '../guests/invite-link.service';

@Module({
  controllers: [EventsController],
  providers: [EventsService, EventOwnershipService, EventOwnerGuard, InviteLinkService],
  exports: [EventOwnershipService, EventOwnerGuard, EventsService, InviteLinkService],
})
export class EventsModule {}
