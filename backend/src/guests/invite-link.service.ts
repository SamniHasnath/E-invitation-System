import { Inject, Injectable } from '@nestjs/common';
import { createHmac } from 'crypto';
import { isUUID } from 'class-validator';
import { APP_CONFIG, AppConfig } from '../config/configuration';
import { safeEqual } from '../common/utils/crypto.util';

/**
 * Personal guest links: /invite/<slug>?g=<guestId>.<signature>
 *
 *  signature = HMAC-SHA256(INVITE_LINK_SECRET, "<guestId>:<inviteVersion>")
 *
 *  - Unforgeable without the server secret; nothing secret is stored in the DB.
 *  - The host can always re-copy the same link (it is recomputed on demand).
 *  - Revocation: bump Guest.inviteVersion → every older link stops working.
 *  - A token is a capability for ONE guest's RSVP only; it is never accepted
 *    as a login credential, and it only works on its own event's invitation.
 *  - Legacy /i/<token> links still resolve (the frontend redirects them).
 */
@Injectable()
export class InviteLinkService {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  token(guestId: string, version: number): string {
    return `${guestId}.${this.sign(guestId, version)}`;
  }

  /** Public invitation website URL, optionally personalised for one guest. */
  inviteUrl(slug: string, guest?: { id: string; inviteVersion: number }): string {
    const base = `${this.config.frontendUrl}/invite/${slug}`;
    return guest ? `${base}?g=${encodeURIComponent(this.token(guest.id, guest.inviteVersion))}` : base;
  }

  /** Returns the guest id if the token is well-formed; signature checked by verify(). */
  parse(token: string): { guestId: string; signature: string } | null {
    const [guestId, signature, extra] = (token ?? '').split('.');
    if (extra !== undefined || !guestId || !signature || !isUUID(guestId) || signature.length !== 43) return null;
    return { guestId, signature };
  }

  verify(guestId: string, version: number, signature: string): boolean {
    return safeEqual(this.sign(guestId, version), signature);
  }

  private sign(guestId: string, version: number) {
    return createHmac('sha256', this.config.inviteLinkSecret).update(`${guestId}:${version}`).digest('base64url');
  }
}
