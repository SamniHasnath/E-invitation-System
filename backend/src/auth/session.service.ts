import { Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import { APP_CONFIG, AppConfig } from '../config/configuration';
import { PrismaService } from '../prisma/prisma.service';
import { AccessTokenPayload } from '../common/types/auth-user';
import { generateToken, hashToken } from '../common/utils/crypto.util';
import { apiError, ErrorCode } from '../common/errors';

export interface ClientMeta {
  userAgent?: string;
  ipAddress?: string;
}

export interface IssuedTokens {
  accessToken: string;
  /** Seconds until the access token expires. */
  expiresIn: number;
  /** Opaque refresh token — only ever sent to the browser as an HTTP-only cookie. */
  refreshToken: string;
  refreshExpiresAt: Date;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** A token rotated less than this long ago is treated as a benign multi-tab race, not theft. */
const ROTATION_GRACE_MS = 10_000;

/**
 * Owns the session / refresh-token lifecycle:
 *  - one Session row per sign-in (device), with an absolute max age;
 *  - refresh tokens rotate on every use (old token revoked, new one issued);
 *  - presenting an already-rotated token outside the grace window is treated
 *    as token theft and revokes the entire session (reuse detection).
 */
@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async createSession(user: User, meta: ClientMeta): Promise<IssuedTokens> {
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        userAgent: meta.userAgent?.slice(0, 255),
        ipAddress: meta.ipAddress?.slice(0, 64),
        expiresAt: new Date(Date.now() + this.config.refresh.sessionMaxAgeDays * DAY_MS),
      },
    });
    const { token, expiresAt } = await this.issueRefreshToken(session.id, session.expiresAt);
    return { ...(await this.signAccessToken(user, session.id)), refreshToken: token, refreshExpiresAt: expiresAt };
  }

  async rotate(presentedToken: string | undefined, meta: ClientMeta): Promise<IssuedTokens & { user: User }> {
    const invalid = () => new UnauthorizedException(apiError(ErrorCode.SESSION_INVALID, 'Your session has expired. Please sign in again.'));
    if (!presentedToken) throw invalid();

    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(presentedToken) },
      include: { session: { include: { user: true } } },
    });
    if (!record) throw invalid();

    const { session } = record;
    const now = new Date();

    if (record.revokedAt) {
      const recentlyRotated = record.replacedById && now.getTime() - record.revokedAt.getTime() < ROTATION_GRACE_MS;
      if (!recentlyRotated && !session.revokedAt) {
        this.logger.warn(`Refresh token reuse detected — revoking session ${session.id}`);
        await this.revokeSession(session.id, 'token_reuse');
      }
      throw invalid();
    }

    if (session.revokedAt || session.expiresAt <= now || record.expiresAt <= now || !session.user.isActive) {
      throw invalid();
    }

    // Atomically claim the token so two concurrent requests can't both rotate it.
    const { token, expiresAt } = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.refreshToken.updateMany({
        where: { id: record.id, revokedAt: null },
        data: { revokedAt: now },
      });
      if (claimed.count !== 1) throw invalid();
      const issued = await this.issueRefreshToken(session.id, session.expiresAt, tx);
      await tx.refreshToken.update({ where: { id: record.id }, data: { replacedById: issued.id } });
      await tx.session.update({
        where: { id: session.id },
        data: { lastUsedAt: now, userAgent: meta.userAgent?.slice(0, 255) ?? session.userAgent, ipAddress: meta.ipAddress?.slice(0, 64) ?? session.ipAddress },
      });
      return issued;
    });

    return {
      ...(await this.signAccessToken(session.user, session.id)),
      refreshToken: token,
      refreshExpiresAt: expiresAt,
      user: session.user,
    };
  }

  /** Logout: revoke the session the presented refresh token belongs to. Idempotent. */
  async revokeByRefreshToken(presentedToken: string | undefined): Promise<void> {
    if (!presentedToken) return;
    const record = await this.prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(presentedToken) } });
    if (record) await this.revokeSession(record.sessionId, 'logout');
  }

  async revokeSession(sessionId: string, reason: string): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.session.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt: now, revokedReason: reason } }),
      this.prisma.refreshToken.updateMany({ where: { sessionId, revokedAt: null }, data: { revokedAt: now } }),
    ]);
  }

  async revokeAllForUser(userId: string, reason: string): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now, revokedReason: reason } }),
      this.prisma.refreshToken.updateMany({ where: { session: { userId }, revokedAt: null }, data: { revokedAt: now } }),
    ]);
  }

  /** Revokes every session of the user except the one making the request (e.g. after a password change). */
  async revokeOthers(userId: string, keepSessionId: string, reason: string): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.session.updateMany({ where: { userId, revokedAt: null, id: { not: keepSessionId } }, data: { revokedAt: now, revokedReason: reason } }),
      this.prisma.refreshToken.updateMany({ where: { session: { userId, id: { not: keepSessionId } }, revokedAt: null }, data: { revokedAt: now } }),
    ]);
  }

  private async signAccessToken(user: User, sessionId: string) {
    const payload: AccessTokenPayload = { sub: user.id, sid: sessionId, role: user.role };
    const accessToken = await this.jwt.signAsync(payload);
    const decoded = this.jwt.decode(accessToken) as { exp: number; iat: number };
    return { accessToken, expiresIn: decoded.exp - decoded.iat };
  }

  private async issueRefreshToken(
    sessionId: string,
    sessionExpiresAt: Date,
    tx: Pick<PrismaService, 'refreshToken'> = this.prisma,
  ) {
    const token = generateToken(48);
    const sliding = new Date(Date.now() + this.config.refresh.ttlDays * DAY_MS);
    const expiresAt = sliding < sessionExpiresAt ? sliding : sessionExpiresAt;
    const row = await tx.refreshToken.create({ data: { sessionId, tokenHash: hashToken(token), expiresAt } });
    return { id: row.id, token, expiresAt };
  }
}
