import { Injectable, NotFoundException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { Event } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { apiError, ErrorCode } from '../common/errors';

/**
 * The single place that decides "does this customer own this event?".
 *
 * Rules:
 *  - ownerId always comes from the validated auth context, never the request.
 *  - The ownership condition is part of the WHERE clause (one query), so there
 *    is no check-then-fetch race.
 *  - Another customer's event returns 404, not 403, so IDs can't be probed.
 *
 * Guests, RSVPs and invitations are always reached THROUGH an owned event,
 * so this one check protects every nested resource.
 */
@Injectable()
export class EventOwnershipService {
  constructor(private readonly prisma: PrismaService) {}

  async findOwnedEventOrThrow(eventId: string, ownerId: string): Promise<Event> {
    const notFound = new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Event not found.'));
    if (!isUUID(eventId)) throw notFound;
    const event = await this.prisma.event.findFirst({ where: { id: eventId, ownerId } });
    if (!event) throw notFound;
    return event;
  }
}
