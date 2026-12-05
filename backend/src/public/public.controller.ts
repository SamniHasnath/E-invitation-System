import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { PublicService } from './public.service';
import { RsvpDto } from './rsvp.dto';

/** Public invitation websites + RSVP. No account, no JWT — scoped by slug and personal tokens. */
@Public()
@Controller('public')
export class PublicController {
  constructor(private readonly svc: PublicService) {}

  @Get('settings')
  settings() {
    return this.svc.publicSettings();
  }

  @Throttle({ default: { limit: () => Number(process.env.RATE_LIMIT_PUBLIC ?? 60), ttl: 60_000 } })
  @Get('invites/:slug')
  invitation(@Param('slug') slug: string, @Query('g') token?: string) {
    return this.svc.getInvitation(slug, typeof token === 'string' && token ? token : undefined);
  }

  @Throttle({ default: { limit: () => Number(process.env.RATE_LIMIT_AUTH ?? 10), ttl: 60_000 } })
  @Post('invites/:slug/rsvp')
  @HttpCode(HttpStatus.OK)
  rsvp(@Param('slug') slug: string, @Body() dto: RsvpDto) {
    return this.svc.rsvp(slug, dto);
  }

  /** Resolves a legacy personal link (/i/<token>) to its invitation website. */
  @Throttle({ default: { limit: () => Number(process.env.RATE_LIMIT_PUBLIC ?? 60), ttl: 60_000 } })
  @Get('guest-links/:token')
  guestLink(@Param('token') token: string) {
    return this.svc.resolveGuestLink(token);
  }
}
