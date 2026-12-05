/**
 * Typed, validated application configuration.
 * The app refuses to start when a required variable is missing or unsafe,
 * so misconfiguration fails loudly instead of silently weakening security.
 */
export interface AppConfig {
  nodeEnv: string;
  isProduction: boolean;
  port: number;
  corsOrigins: string[];
  frontendUrl: string;
  jwt: { accessSecret: string; accessTtl: string; issuer: string; audience: string };
  refresh: { ttlDays: number; sessionMaxAgeDays: number; cookieName: string };
  cookie: { secure: boolean; sameSite: 'strict' | 'lax' | 'none'; domain?: string };
  tokens: { passwordResetTtlMinutes: number; emailVerificationTtlHours: number };
  requireEmailVerification: boolean;
  inviteLinkSecret: string;
  uploads: { dir: string; maxMb: number };
  storage: { driver: 'local' | 'cloudinary'; cloudinary: { cloudName: string; apiKey: string; apiSecret: string; folder: string } };
  rateLimit: { global: number; auth: number };
  mail: {
    transport: 'console' | 'smtp';
    from: string;
    smtp: { host?: string; port: number; secure: boolean; user?: string; pass?: string };
  };
}

const bool = (v: string | undefined, fallback: boolean) =>
  v === undefined || v === '' ? fallback : ['true', '1', 'yes'].includes(v.toLowerCase());

const int = (name: string, v: string | undefined, fallback: number) => {
  if (v === undefined || v === '') return fallback;
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`${name} must be a positive integer`);
  return n;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const errors: string[] = [];
  const required = (name: string) => {
    const v = env[name];
    if (!v) errors.push(`${name} is required`);
    return v ?? '';
  };

  const nodeEnv = env.NODE_ENV ?? 'development';
  const isProduction = nodeEnv === 'production';

  required('DATABASE_URL');
  const accessSecret = required('JWT_ACCESS_SECRET');
  if (accessSecret && accessSecret.length < 32) errors.push('JWT_ACCESS_SECRET must be at least 32 characters');
  if (accessSecret.startsWith('REPLACE_WITH')) errors.push('JWT_ACCESS_SECRET still has the placeholder value');

  const inviteSecret = required('INVITE_LINK_SECRET');
  if (inviteSecret && inviteSecret.length < 32) errors.push('INVITE_LINK_SECRET must be at least 32 characters');
  if (inviteSecret.startsWith('REPLACE_WITH')) errors.push('INVITE_LINK_SECRET still has the placeholder value');
  if (inviteSecret && inviteSecret === accessSecret) errors.push('INVITE_LINK_SECRET must differ from JWT_ACCESS_SECRET');

  const sameSite = (env.COOKIE_SAMESITE ?? 'strict').toLowerCase();
  if (!['strict', 'lax', 'none'].includes(sameSite)) errors.push('COOKIE_SAMESITE must be strict, lax or none');
  const cookieSecure = bool(env.COOKIE_SECURE, isProduction);
  if (sameSite === 'none' && !cookieSecure) errors.push('COOKIE_SAMESITE=none requires COOKIE_SECURE=true');
  if (isProduction && !cookieSecure) errors.push('COOKIE_SECURE must be true in production');

  const transport = (env.MAIL_TRANSPORT ?? 'console').toLowerCase();
  if (!['console', 'smtp'].includes(transport)) errors.push('MAIL_TRANSPORT must be console or smtp');
  if (transport === 'smtp' && !env.SMTP_HOST) errors.push('SMTP_HOST is required when MAIL_TRANSPORT=smtp');

  const storageDriver = (env.STORAGE_DRIVER ?? 'local').toLowerCase();
  if (!['local', 'cloudinary'].includes(storageDriver)) errors.push('STORAGE_DRIVER must be local or cloudinary');
  if (storageDriver === 'cloudinary') {
    for (const k of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) if (!env[k]) errors.push(`${k} is required when STORAGE_DRIVER=cloudinary`);
  }

  if (errors.length) {
    throw new Error(`Invalid environment configuration:\n  - ${errors.join('\n  - ')}`);
  }

  return {
    nodeEnv,
    isProduction,
    port: int('PORT', env.PORT, 3000),
    corsOrigins: (env.CORS_ORIGINS ?? 'http://localhost:5173').split(',').map((o) => o.trim()).filter(Boolean),
    frontendUrl: (env.FRONTEND_URL ?? 'http://localhost:5173').replace(/\/$/, ''),
    jwt: {
      accessSecret,
      accessTtl: env.JWT_ACCESS_TTL ?? '15m',
      issuer: env.JWT_ISSUER ?? 'inviteaura-api',
      audience: env.JWT_AUDIENCE ?? 'inviteaura-web',
    },
    refresh: {
      ttlDays: int('REFRESH_TOKEN_TTL_DAYS', env.REFRESH_TOKEN_TTL_DAYS, 7),
      sessionMaxAgeDays: int('SESSION_MAX_AGE_DAYS', env.SESSION_MAX_AGE_DAYS, 30),
      cookieName: env.REFRESH_COOKIE_NAME ?? 'vv_rt',
    },
    cookie: {
      secure: cookieSecure,
      sameSite: sameSite as 'strict' | 'lax' | 'none',
      domain: env.COOKIE_DOMAIN || undefined,
    },
    tokens: {
      passwordResetTtlMinutes: int('PASSWORD_RESET_TTL_MINUTES', env.PASSWORD_RESET_TTL_MINUTES, 30),
      emailVerificationTtlHours: int('EMAIL_VERIFICATION_TTL_HOURS', env.EMAIL_VERIFICATION_TTL_HOURS, 24),
    },
    requireEmailVerification: bool(env.REQUIRE_EMAIL_VERIFICATION, true),
    inviteLinkSecret: inviteSecret,
    uploads: { dir: env.UPLOAD_DIR || 'uploads', maxMb: int('UPLOAD_MAX_MB', env.UPLOAD_MAX_MB, 5) },
    storage: {
      driver: storageDriver as 'local' | 'cloudinary',
      cloudinary: {
        cloudName: env.CLOUDINARY_CLOUD_NAME ?? '',
        apiKey: env.CLOUDINARY_API_KEY ?? '',
        apiSecret: env.CLOUDINARY_API_SECRET ?? '',
        folder: env.CLOUDINARY_FOLDER || 'inviteaura',
      },
    },
    rateLimit: {
      global: int('RATE_LIMIT_GLOBAL', env.RATE_LIMIT_GLOBAL, 120),
      auth: int('RATE_LIMIT_AUTH', env.RATE_LIMIT_AUTH, 10),
    },
    mail: {
      transport: transport as 'console' | 'smtp',
      from: env.MAIL_FROM ?? 'InviteAura <no-reply@inviteaura.local>',
      smtp: {
        host: env.SMTP_HOST || undefined,
        port: int('SMTP_PORT', env.SMTP_PORT, 587),
        secure: bool(env.SMTP_SECURE, false),
        user: env.SMTP_USER || undefined,
        pass: env.SMTP_PASS || undefined,
      },
    },
  };
}

export const APP_CONFIG = 'APP_CONFIG';
