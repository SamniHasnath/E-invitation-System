import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { APP_CONFIG, AppConfig } from '../../config/configuration';
import { PrismaService } from '../../prisma/prisma.service';
import { AccessTokenPayload, AuthUser } from '../../common/types/auth-user';
import { apiError, ErrorCode } from '../../common/errors';

/**
 * Validates the Bearer access token (signature, expiry, issuer, audience),
 * then re-checks the database on every request so that:
 *  - disabled accounts lose access immediately,
 *  - revoked sessions (logout / password reset / reuse detection) stop working
 *    immediately rather than when the 15-minute token expires,
 *  - the role used for authorization is the CURRENT database role.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    @Inject(APP_CONFIG) config: AppConfig,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.jwt.accessSecret,
      issuer: config.jwt.issuer,
      audience: config.jwt.audience,
      algorithms: ['HS256'],
    });
  }

  async validate(payload: AccessTokenPayload): Promise<AuthUser> {
    const session = await this.prisma.session.findUnique({
      where: { id: payload.sid },
      include: { user: true },
    });
    const now = new Date();
    if (!session || session.userId !== payload.sub || session.revokedAt || session.expiresAt <= now) {
      throw new UnauthorizedException(apiError(ErrorCode.SESSION_INVALID, 'Your session has ended. Please sign in again.'));
    }
    const { user } = session;
    if (!user.isActive) {
      throw new UnauthorizedException(apiError(ErrorCode.ACCOUNT_DISABLED, 'This account has been disabled.'));
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      emailVerified: user.emailVerified,
      sessionId: session.id,
    };
  }
}
