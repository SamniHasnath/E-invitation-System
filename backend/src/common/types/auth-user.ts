import { Role } from '@prisma/client';

/** Identity attached to `request.user` after JWT validation. Always server-derived. */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  emailVerified: boolean;
  sessionId: string;
}

/** Claims carried inside the short-lived access token. */
export interface AccessTokenPayload {
  sub: string; // user id
  sid: string; // session id
  role: Role; // informational only — the DB role is authoritative
}
