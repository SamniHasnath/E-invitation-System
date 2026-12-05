import { Throttle } from '@nestjs/throttler';

/**
 * Stricter per-IP rate limit for credential and token endpoints
 * (brute-force / enumeration / email-bombing protection).
 * Limit is read from RATE_LIMIT_AUTH (requests per minute).
 */
export const AuthThrottle = () =>
  Throttle({ default: { limit: () => Number(process.env.RATE_LIMIT_AUTH ?? 10), ttl: 60_000 } });
