import { Role } from '@prisma/client';
import {
  bearer, createTestApp, lastMailToken, login, refreshCookie, registerCustomer, resetDatabase,
  STRONG_PASSWORD, TestContext, XHR,
} from './helpers';
import { hashToken } from '../src/common/utils/crypto.util';

describe('Authentication (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
    ctx.mail.clearOutbox();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  // ------------------------------------------------------------ registration
  describe('POST /api/auth/register', () => {
    const valid = { name: 'Amara Perera', email: 'Amara@Example.com', password: STRONG_PASSWORD, confirmPassword: STRONG_PASSWORD, acceptTerms: true };

    it('registers a customer, hashes the password and sends a verification email', async () => {
      const res = await ctx.http().post('/api/auth/register').send(valid).expect(201);

      expect(res.body.user).toMatchObject({ email: 'amara@example.com', role: 'CUSTOMER', emailVerified: false });
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.requiresEmailVerification).toBe(true);

      const user = await ctx.prisma.user.findUniqueOrThrow({ where: { email: 'amara@example.com' } });
      expect(user.role).toBe(Role.CUSTOMER);
      expect(user.passwordHash).not.toContain(STRONG_PASSWORD);
      expect(user.passwordHash.startsWith('$argon2id$')).toBe(true);
      expect(ctx.mail.getOutbox()).toHaveLength(1);
    });

    it('rejects a duplicate email (case-insensitive) with 409 EMAIL_TAKEN', async () => {
      await ctx.http().post('/api/auth/register').send(valid).expect(201);
      const res = await ctx.http().post('/api/auth/register').send({ ...valid, email: 'AMARA@example.com' }).expect(409);
      expect(res.body.code).toBe('EMAIL_TAKEN');
    });

    it('refuses a client-supplied role (no privilege escalation)', async () => {
      const res = await ctx.http().post('/api/auth/register').send({ ...valid, role: 'ADMIN' }).expect(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
      expect(await ctx.prisma.user.count({ where: { role: Role.ADMIN } })).toBe(0);
    });

    it('validates fields: email format, weak password, mismatch, terms', async () => {
      const bad = await ctx.http().post('/api/auth/register')
        .send({ name: '', email: 'not-an-email', password: 'weak', confirmPassword: 'weak', acceptTerms: false })
        .expect(400);
      expect(Object.keys(bad.body.errors)).toEqual(expect.arrayContaining(['name', 'email', 'password', 'acceptTerms']));

      const mismatch = await ctx.http().post('/api/auth/register').send({ ...valid, confirmPassword: 'Different2026' }).expect(400);
      expect(mismatch.body.errors.confirmPassword).toBeDefined();
    });
  });

  // ------------------------------------------------------- email verification
  describe('email verification', () => {
    it('blocks login until verified, then allows it', async () => {
      await registerCustomer(ctx, 'nimal@example.com', 'Nimal', false);
      const blocked = await ctx.http().post('/api/auth/login').send({ email: 'nimal@example.com', password: STRONG_PASSWORD }).expect(403);
      expect(blocked.body.code).toBe('EMAIL_NOT_VERIFIED');

      const token = lastMailToken(ctx.mail, 'nimal@example.com');
      await ctx.http().post('/api/auth/verify-email').send({ token }).expect(200);
      await login(ctx, 'nimal@example.com');
    });

    it('rejects an unknown or expired verification token', async () => {
      await ctx.http().post('/api/auth/verify-email').send({ token: 'nope' }).expect(400);

      await registerCustomer(ctx, 'old@example.com', 'Old', false);
      const token = lastMailToken(ctx.mail, 'old@example.com');
      await ctx.prisma.emailVerificationToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
      const res = await ctx.http().post('/api/auth/verify-email').send({ token }).expect(400);
      expect(res.body.code).toBe('TOKEN_EXPIRED');
    });

    it('resend-verification gives the same response for unknown emails', async () => {
      const a = await ctx.http().post('/api/auth/resend-verification').send({ email: 'ghost@example.com' }).expect(200);
      await registerCustomer(ctx, 'real@example.com', 'Real', false);
      const b = await ctx.http().post('/api/auth/resend-verification').send({ email: 'real@example.com' }).expect(200);
      expect(a.body).toEqual(b.body);
    });
  });

  // ------------------------------------------------------------------- login
  describe('POST /api/auth/login', () => {
    beforeEach(() => registerCustomer(ctx, 'kasun@example.com', 'Kasun'));

    it('returns an access token, the user role and an HTTP-only refresh cookie', async () => {
      const res = await ctx.http().post('/api/auth/login').send({ email: 'KASUN@example.com', password: STRONG_PASSWORD }).expect(200);
      expect(res.body.accessToken).toEqual(expect.any(String));
      expect(res.body.user.role).toBe('CUSTOMER');
      expect(res.body.refreshToken).toBeUndefined(); // never in the body

      const raw = (res.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('vv_rt='))!;
      expect(raw).toMatch(/HttpOnly/i);
      expect(raw).toMatch(/SameSite=Strict/i);
      expect(raw).toMatch(/Path=\/api\/auth/);

      const stored = await ctx.prisma.refreshToken.findFirstOrThrow();
      expect(stored.tokenHash).toBe(hashToken(refreshCookie(res)!.split('=')[1])); // only the hash is stored
    });

    it('rejects a wrong password with a generic message', async () => {
      const res = await ctx.http().post('/api/auth/login').send({ email: 'kasun@example.com', password: 'Wrong2026pass' }).expect(401);
      expect(res.body).toMatchObject({ code: 'INVALID_CREDENTIALS', message: 'Incorrect email or password.' });
    });

    it('rejects an unknown account with the SAME response (no enumeration)', async () => {
      const wrongPw = await ctx.http().post('/api/auth/login').send({ email: 'kasun@example.com', password: 'Wrong2026pass' }).expect(401);
      const unknown = await ctx.http().post('/api/auth/login').send({ email: 'nobody@example.com', password: 'Wrong2026pass' }).expect(401);
      expect(unknown.body).toEqual(wrongPw.body);
    });

    it('rejects a disabled account after a correct password', async () => {
      await ctx.prisma.user.update({ where: { email: 'kasun@example.com' }, data: { isActive: false } });
      const res = await ctx.http().post('/api/auth/login').send({ email: 'kasun@example.com', password: STRONG_PASSWORD }).expect(403);
      expect(res.body.code).toBe('ACCOUNT_DISABLED');
    });

    it('revokes access immediately when an account is disabled mid-session', async () => {
      const { accessToken } = await login(ctx, 'kasun@example.com');
      await ctx.http().get('/api/auth/me').set(bearer(accessToken)).expect(200);
      await ctx.prisma.user.update({ where: { email: 'kasun@example.com' }, data: { isActive: false } });
      await ctx.http().get('/api/auth/me').set(bearer(accessToken)).expect(401);
    });

    it('validates input', async () => {
      const res = await ctx.http().post('/api/auth/login').send({ email: 'bad', password: '' }).expect(400);
      expect(res.body.errors).toHaveProperty('email');
      expect(res.body.errors).toHaveProperty('password');
    });
  });

  // ----------------------------------------------------------------- /me
  describe('GET /api/auth/me', () => {
    it('requires a valid bearer token', async () => {
      await ctx.http().get('/api/auth/me').expect(401);
      await ctx.http().get('/api/auth/me').set(bearer('garbage.token.value')).expect(401);
    });

    it('returns the current user without sensitive fields', async () => {
      await registerCustomer(ctx, 'me@example.com', 'Me');
      const { accessToken } = await login(ctx, 'me@example.com');
      const res = await ctx.http().get('/api/auth/me').set(bearer(accessToken)).expect(200);
      expect(res.body.user).toMatchObject({ email: 'me@example.com', role: 'CUSTOMER' });
      expect(res.body.user.passwordHash).toBeUndefined();
    });
  });

  // --------------------------------------------------------------- refresh
  describe('POST /api/auth/refresh', () => {
    beforeEach(() => registerCustomer(ctx, 'rot@example.com', 'Rot'));

    it('rotates the refresh token and issues a new access token', async () => {
      const { cookie } = await login(ctx, 'rot@example.com');
      const res = await ctx.http().post('/api/auth/refresh').set(XHR).set('Cookie', cookie).expect(200);
      const next = refreshCookie(res)!;
      expect(res.body.accessToken).toEqual(expect.any(String));
      expect(next).toBeDefined();
      expect(next).not.toEqual(cookie);
      await ctx.http().get('/api/auth/me').set(bearer(res.body.accessToken)).expect(200);
    });

    it('detects reuse of a rotated token and revokes the whole session', async () => {
      const { cookie, accessToken } = await login(ctx, 'rot@example.com');
      const first = await ctx.http().post('/api/auth/refresh').set(XHR).set('Cookie', cookie).expect(200);
      const rotated = refreshCookie(first)!;

      // Simulate an attacker replaying the OLD token after the grace window.
      await ctx.prisma.refreshToken.updateMany({ where: { replacedById: { not: null } }, data: { revokedAt: new Date(Date.now() - 60_000) } });
      await ctx.http().post('/api/auth/refresh').set(XHR).set('Cookie', cookie).expect(401);

      // The legitimate holder of the new token is now logged out too.
      await ctx.http().post('/api/auth/refresh').set(XHR).set('Cookie', rotated).expect(401);
      await ctx.http().get('/api/auth/me').set(bearer(accessToken)).expect(401);
      const session = await ctx.prisma.session.findFirstOrThrow();
      expect(session.revokedReason).toBe('token_reuse');
    });

    it('rejects missing/invalid cookies and requests without the CSRF header', async () => {
      await ctx.http().post('/api/auth/refresh').set(XHR).expect(401);
      await ctx.http().post('/api/auth/refresh').set(XHR).set('Cookie', 'vv_rt=forged').expect(401);
      const { cookie } = await login(ctx, 'rot@example.com');
      const res = await ctx.http().post('/api/auth/refresh').set('Cookie', cookie).expect(403);
      expect(res.body.code).toBe('CSRF_CHECK_FAILED');
    });

    it('rejects an expired refresh token', async () => {
      const { cookie } = await login(ctx, 'rot@example.com');
      await ctx.prisma.refreshToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
      await ctx.http().post('/api/auth/refresh').set(XHR).set('Cookie', cookie).expect(401);
    });
  });

  // ---------------------------------------------------------------- logout
  describe('logout', () => {
    beforeEach(() => registerCustomer(ctx, 'bye@example.com', 'Bye'));

    it('revokes the session: refresh token and access token both stop working', async () => {
      const { cookie, accessToken } = await login(ctx, 'bye@example.com');
      const res = await ctx.http().post('/api/auth/logout').set(XHR).set('Cookie', cookie).expect(200);
      expect((res.headers['set-cookie'] as unknown as string[]).join()).toMatch(/vv_rt=;/);

      await ctx.http().post('/api/auth/refresh').set(XHR).set('Cookie', cookie).expect(401);
      await ctx.http().get('/api/auth/me').set(bearer(accessToken)).expect(401);
    });

    it('logout-all signs out every device', async () => {
      const a = await login(ctx, 'bye@example.com');
      const b = await login(ctx, 'bye@example.com');
      await ctx.http().post('/api/auth/logout-all').set(bearer(a.accessToken)).expect(200);
      await ctx.http().get('/api/auth/me').set(bearer(b.accessToken)).expect(401);
      await ctx.http().post('/api/auth/refresh').set(XHR).set('Cookie', b.cookie).expect(401);
    });
  });

  // -------------------------------------------------------- password reset
  describe('password reset', () => {
    beforeEach(() => registerCustomer(ctx, 'forgot@example.com', 'Forgot'));

    it('returns the same response for known and unknown emails', async () => {
      const known = await ctx.http().post('/api/auth/forgot-password').send({ email: 'forgot@example.com' }).expect(200);
      const unknown = await ctx.http().post('/api/auth/forgot-password').send({ email: 'ghost@example.com' }).expect(200);
      expect(unknown.body).toEqual(known.body);
      expect(ctx.mail.getOutbox().filter((m) => m.to === 'ghost@example.com')).toHaveLength(0);
    });

    it('resets the password with a valid single-use token and signs out other sessions', async () => {
      const old = await login(ctx, 'forgot@example.com');
      await ctx.http().post('/api/auth/forgot-password').send({ email: 'forgot@example.com' }).expect(200);
      const token = lastMailToken(ctx.mail, 'forgot@example.com');

      const stored = await ctx.prisma.passwordResetToken.findFirstOrThrow();
      expect(stored.tokenHash).toBe(hashToken(token)); // plaintext never stored

      await ctx.http().post('/api/auth/reset-password/validate').send({ token }).expect(200);
      await ctx.http().post('/api/auth/reset-password')
        .send({ token, password: 'NewVows2027', confirmPassword: 'NewVows2027' }).expect(200);

      await ctx.http().post('/api/auth/login').send({ email: 'forgot@example.com', password: STRONG_PASSWORD }).expect(401);
      await login(ctx, 'forgot@example.com', 'NewVows2027');
      await ctx.http().get('/api/auth/me').set(bearer(old.accessToken)).expect(401);

      // Single use.
      const reuse = await ctx.http().post('/api/auth/reset-password')
        .send({ token, password: 'Another2027', confirmPassword: 'Another2027' }).expect(400);
      expect(reuse.body.code).toBe('TOKEN_INVALID');
    });

    it('rejects an expired token', async () => {
      await ctx.http().post('/api/auth/forgot-password').send({ email: 'forgot@example.com' }).expect(200);
      const token = lastMailToken(ctx.mail, 'forgot@example.com');
      await ctx.prisma.passwordResetToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
      const res = await ctx.http().post('/api/auth/reset-password')
        .send({ token, password: 'NewVows2027', confirmPassword: 'NewVows2027' }).expect(400);
      expect(res.body.code).toBe('TOKEN_EXPIRED');
    });

    it('invalidates older reset links when a new one is requested', async () => {
      await ctx.http().post('/api/auth/forgot-password').send({ email: 'forgot@example.com' }).expect(200);
      const first = lastMailToken(ctx.mail, 'forgot@example.com');
      await ctx.http().post('/api/auth/forgot-password').send({ email: 'forgot@example.com' }).expect(200);
      await ctx.http().post('/api/auth/reset-password/validate').send({ token: first }).expect(400);
    });

    it('rejects a weak new password', async () => {
      await ctx.http().post('/api/auth/forgot-password').send({ email: 'forgot@example.com' }).expect(200);
      const token = lastMailToken(ctx.mail, 'forgot@example.com');
      await ctx.http().post('/api/auth/reset-password').send({ token, password: 'short', confirmPassword: 'short' }).expect(400);
    });
  });
});
