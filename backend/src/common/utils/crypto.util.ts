import { createHash, randomBytes, timingSafeEqual } from 'crypto';

/** 256-bit+ URL-safe random token (refresh / reset / verification tokens). */
export const generateToken = (bytes = 32): string => randomBytes(bytes).toString('base64url');

/**
 * SHA-256 is appropriate for high-entropy random tokens (unlike passwords,
 * they cannot be brute-forced), and allows an indexed lookup by hash.
 */
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

export const safeEqual = (a: string, b: string): boolean => {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
};
