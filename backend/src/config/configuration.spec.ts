import { loadConfig } from './configuration';

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_ACCESS_SECRET: 'x'.repeat(40),
  INVITE_LINK_SECRET: 'y'.repeat(40),
};

describe('loadConfig', () => {
  it('loads sensible defaults', () => {
    const c = loadConfig({ ...base });
    expect(c.jwt.accessTtl).toBe('15m');
    expect(c.cookie.sameSite).toBe('strict');
    expect(c.requireEmailVerification).toBe(true);
  });

  it('rejects missing or short secrets', () => {
    expect(() => loadConfig({ DATABASE_URL: base.DATABASE_URL })).toThrow(/JWT_ACCESS_SECRET is required/);
    expect(() => loadConfig({ ...base, INVITE_LINK_SECRET: undefined })).toThrow(/INVITE_LINK_SECRET is required/);
    expect(() => loadConfig({ ...base, INVITE_LINK_SECRET: base.JWT_ACCESS_SECRET })).toThrow(/must differ/);
    expect(() => loadConfig({ ...base, JWT_ACCESS_SECRET: 'short' })).toThrow(/at least 32/);
  });

  it('refuses insecure cookies in production', () => {
    expect(() => loadConfig({ ...base, NODE_ENV: 'production', COOKIE_SECURE: 'false' })).toThrow(/COOKIE_SECURE/);
  });

  it('requires SameSite=None cookies to be Secure', () => {
    expect(() => loadConfig({ ...base, COOKIE_SAMESITE: 'none', COOKIE_SECURE: 'false' })).toThrow(/requires COOKIE_SECURE/);
  });

  it('requires SMTP_HOST when using the smtp transport', () => {
    expect(() => loadConfig({ ...base, MAIL_TRANSPORT: 'smtp' })).toThrow(/SMTP_HOST/);
  });
});
