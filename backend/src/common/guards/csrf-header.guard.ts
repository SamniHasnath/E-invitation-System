import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { apiError, ErrorCode } from '../errors';

/**
 * Defence-in-depth for cookie-authenticated endpoints (/refresh, /logout).
 * Browsers cannot send a custom header cross-origin without a CORS preflight,
 * which our CORS policy rejects for unknown origins. Combined with
 * SameSite=strict cookies this blocks CSRF against the refresh cookie.
 */
@Injectable()
export class CsrfHeaderGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    if (req.headers['x-requested-with'] !== 'XMLHttpRequest') {
      throw new ForbiddenException(apiError(ErrorCode.CSRF_CHECK_FAILED, 'Missing required request header.'));
    }
    return true;
  }
}
