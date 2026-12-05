import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Event, Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { EventsService } from './events.service';
import { EventOwnerGuard } from './guards/event-owner.guard';
import { OwnedEvent } from './owned-event.decorator';
import { UpdateEventDto } from './dto/event.dto';
import { BulkGuestsDto, CreateGuestDto, MarkSentDto, UpdateGuestDto } from './dto/guest.dto';

/**
 * Customer events, guests and RSVP stats.
 * Events are created from an APPROVED template request (POST /invitations).
 * Every `:eventId` route goes through EventOwnerGuard (owner-scoped lookup, 404 otherwise).
 */
@Roles(Role.CUSTOMER)
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  list(@CurrentUser('id') userId: string) {
    return this.events.listForOwner(userId);
  }

  @UseGuards(EventOwnerGuard)
  @Get(':eventId')
  get(@OwnedEvent() event: Event) {
    return this.events.get(event);
  }

  @UseGuards(EventOwnerGuard)
  @Patch(':eventId')
  update(@OwnedEvent() event: Event, @Body() dto: UpdateEventDto) {
    return this.events.update(event, dto);
  }

  @UseGuards(EventOwnerGuard)
  @Delete(':eventId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@OwnedEvent() event: Event) {
    return this.events.remove(event);
  }

  // ------------------------------------------------------------- guests

  @UseGuards(EventOwnerGuard)
  @Get(':eventId/guests')
  guests(@OwnedEvent() event: Event) {
    return this.events.listGuests(event);
  }

  @UseGuards(EventOwnerGuard)
  @Post(':eventId/guests')
  async addGuest(@OwnedEvent() event: Event, @Body() dto: CreateGuestDto) {
    const [guest] = await this.events.addGuests(event, [dto]);
    return guest;
  }

  /** Bulk add / CSV import (parsed on the client, validated here). */
  @UseGuards(EventOwnerGuard)
  @Post(':eventId/guests/bulk')
  addGuests(@OwnedEvent() event: Event, @Body() dto: BulkGuestsDto) {
    return this.events.addGuests(event, dto.guests);
  }

  @UseGuards(EventOwnerGuard)
  @Post(':eventId/guests/mark-sent')
  @HttpCode(HttpStatus.OK)
  markSent(@OwnedEvent() event: Event, @Body() dto: MarkSentDto) {
    return this.events.markSent(event, dto.guestIds, dto.sent);
  }

  @UseGuards(EventOwnerGuard)
  @Patch(':eventId/guests/:guestId')
  updateGuest(@OwnedEvent() event: Event, @Param('guestId') guestId: string, @Body() dto: UpdateGuestDto) {
    return this.events.updateGuest(event, guestId, dto);
  }

  @UseGuards(EventOwnerGuard)
  @Delete(':eventId/guests/:guestId')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeGuest(@OwnedEvent() event: Event, @Param('guestId') guestId: string) {
    return this.events.removeGuest(event, guestId);
  }

  @UseGuards(EventOwnerGuard)
  @Post(':eventId/guests/:guestId/reset-link')
  @HttpCode(HttpStatus.OK)
  resetLink(@OwnedEvent() event: Event, @Param('guestId') guestId: string) {
    return this.events.resetGuestLink(event, guestId);
  }

  // -------------------------------------------------------------- RSVPs

  @UseGuards(EventOwnerGuard)
  @Get(':eventId/rsvp-stats')
  rsvpStats(@OwnedEvent() event: Event) {
    return this.events.rsvpStats(event);
  }

  /** RSVP history (every submission, newest first). */
  @UseGuards(EventOwnerGuard)
  @Get(':eventId/responses')
  responses(@OwnedEvent() event: Event) {
    return this.events.responses(event);
  }
}
