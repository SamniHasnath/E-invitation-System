import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { Role, User } from '@prisma/client';
import { APP_CONFIG, AppConfig } from '../config/configuration';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { SettingsService } from '../settings/settings.service';
import { SafeUser, UsersService } from '../users/users.service';
import { PasswordService } from './password.service';
import { ClientMeta, IssuedTokens, SessionService } from './session.service';
import { generateToken, hashToken } from '../common/utils/crypto.util';
import { apiError, ErrorCode } from '../common/errors';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

const GENERIC_RESET_MESSAGE =
  'If an account exists for that email, we have sent a link to reset your password.';
const GENERIC_RESEND_MESSAGE =
  'If that email belongs to an account awaiting verification, a new verification link has been sent.';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionService,
    private readonly mail: MailService,
    private readonly settings: SettingsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  // ---------------------------------------------------------------- register

  async register(dto: RegisterDto) {
    if (!(await this.settings.get()).allowRegistration) {
      throw new ForbiddenException(apiError(ErrorCode.REGISTRATION_CLOSED, 'New registrations are currently paused. Please try again later.'));
    }
    this.assertPasswordsMatch(dto.password, dto.confirmPassword);

    const existing = await this.users.findByEmail(dto.email);
    if (existing) {
      // Trade-off: the registration UI must tell people the address is in use.
      // This endpoint is rate-limited to limit enumeration through it.
      throw new ConflictException(apiError(ErrorCode.EMAIL_TAKEN, 'An account with this email already exists.'));
    }

    const user = await this.users.create({
      name: dto.name,
      email: dto.email,
      passwordHash: await this.passwords.hash(dto.password),
      role: Role.CUSTOMER, // ALWAYS customer — never taken from the request
      emailVerified: !this.config.requireEmailVerification,
    });

    if (this.config.requireEmailVerification) await this.issueVerificationEmail(user);

    return {
      user: this.users.toSafe(user),
      requiresEmailVerification: this.config.requireEmailVerification,
      message: this.config.requireEmailVerification
        ? 'Account created. Please check your email to verify your address.'
        : 'Account created. You can now sign in.',
    };
  }

  // ------------------------------------------------------------------- login

  async login(dto: LoginDto, meta: ClientMeta): Promise<{ user: SafeUser; tokens: IssuedTokens }> {
    const user = await this.users.findByEmail(dto.email);
    const invalid = new UnauthorizedException(apiError(ErrorCode.INVALID_CREDENTIALS, 'Incorrect email or password.'));

    if (!user) {
      await this.passwords.verifyDummy(dto.password); // equalise timing for unknown emails
      throw invalid;
    }
    if (!(await this.passwords.verify(user.passwordHash, dto.password))) throw invalid;

    // Status checks happen only AFTER the password is proven, so they leak nothing to guessers.
    if (!user.isActive) {
      throw new ForbiddenException(apiError(ErrorCode.ACCOUNT_DISABLED, 'This account has been disabled. Please contact support.'));
    }
    if (this.config.requireEmailVerification && !user.emailVerified && user.role === Role.CUSTOMER) {
      throw new ForbiddenException(apiError(ErrorCode.EMAIL_NOT_VERIFIED, 'Please verify your email address before signing in.'));
    }

    const tokens = await this.sessions.createSession(user, meta);
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return { user: this.users.toSafe(user), tokens };
  }

  // --------------------------------------------------------- refresh / logout

  async refresh(refreshToken: string | undefined, meta: ClientMeta) {
    const { user, ...tokens } = await this.sessions.rotate(refreshToken, meta);
    return { user: this.users.toSafe(user), tokens };
  }

  logout(refreshToken: string | undefined) {
    return this.sessions.revokeByRefreshToken(refreshToken);
  }

  logoutAll(userId: string) {
    return this.sessions.revokeAllForUser(userId, 'logout_all');
  }

  async me(userId: string): Promise<SafeUser> {
    const user = await this.users.findSafeById(userId);
    if (!user) throw new UnauthorizedException(apiError(ErrorCode.UNAUTHENTICATED, 'Please sign in to continue.'));
    return user;
  }

  // ----------------------------------------------------------------- profile

  async updateProfile(userId: string, name: string): Promise<SafeUser> {
    await this.prisma.user.update({ where: { id: userId }, data: { name } });
    return this.me(userId);
  }

  /** Requires the current password; signs out every OTHER device afterwards. */
  async changePassword(userId: string, sessionId: string, current: string, password: string, confirm: string) {
    this.assertPasswordsMatch(password, confirm);
    const user = await this.users.findById(userId);
    if (!user || !(await this.passwords.verify(user.passwordHash, current))) {
      throw new BadRequestException({ code: ErrorCode.VALIDATION_FAILED, message: 'Your current password is incorrect.', errors: { currentPassword: ['Incorrect password'] } });
    }
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash: await this.passwords.hash(password), passwordChangedAt: new Date() } });
    await this.sessions.revokeOthers(userId, sessionId, 'password_changed');
    return { message: 'Your password has been changed. Other devices have been signed out.' };
  }

  // --------------------------------------------------------- password reset

  async forgotPassword(email: string) {
    const user = await this.users.findByEmail(email);
    if (user && user.isActive) {
      const token = generateToken();
      await this.prisma.$transaction([
        // Only the newest link works: supersede any outstanding ones.
        this.prisma.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
        this.prisma.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash: hashToken(token),
            expiresAt: new Date(Date.now() + this.config.tokens.passwordResetTtlMinutes * 60_000),
          },
        }),
      ]);
      await this.mail.sendPasswordResetEmail(user.email, user.name, token);
    } else {
      await this.passwords.verifyDummy(email); // keep response timing similar
    }
    // Identical response whether or not the account exists (no enumeration).
    return { message: GENERIC_RESET_MESSAGE };
  }

  async validateResetToken(token: string) {
    await this.findUsableResetToken(token);
    return { valid: true };
  }

  async resetPassword(dto: ResetPasswordDto) {
    this.assertPasswordsMatch(dto.password, dto.confirmPassword);
    const record = await this.findUsableResetToken(dto.token);
    const passwordHash = await this.passwords.hash(dto.password);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.passwordResetToken.updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: now } });
      if (consumed.count !== 1) throw this.tokenInvalid('This reset link is no longer valid.');
      await tx.user.update({ where: { id: record.userId }, data: { passwordHash, passwordChangedAt: now } });
    });

    // A password change signs the user out everywhere.
    await this.sessions.revokeAllForUser(record.userId, 'password_reset');
    return { message: 'Your password has been updated. Please sign in with your new password.' };
  }

  // ------------------------------------------------------ email verification

  async verifyEmail(token: string) {
    const record = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });
    if (!record) throw this.tokenInvalid('This verification link is invalid.');
    if (record.verifiedAt || record.user.emailVerified) {
      return { message: 'Your email is already verified. You can sign in.', alreadyVerified: true };
    }
    if (record.expiresAt <= new Date()) {
      throw new BadRequestException(apiError(ErrorCode.TOKEN_EXPIRED, 'This verification link has expired. Request a new one.'));
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.emailVerificationToken.update({ where: { id: record.id }, data: { verifiedAt: now } }),
      this.prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true, emailVerifiedAt: now } }),
    ]);
    return { message: 'Your email has been verified. You can now sign in.', alreadyVerified: false };
  }

  async resendVerification(email: string) {
    const user = await this.users.findByEmail(email);
    if (user && user.isActive && !user.emailVerified) {
      await this.issueVerificationEmail(user);
    }
    return { message: GENERIC_RESEND_MESSAGE };
  }

  // ---------------------------------------------------------------- helpers

  private async issueVerificationEmail(user: User) {
    const token = generateToken();
    await this.prisma.$transaction([
      this.prisma.emailVerificationToken.deleteMany({ where: { userId: user.id, verifiedAt: null } }),
      this.prisma.emailVerificationToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + this.config.tokens.emailVerificationTtlHours * 3_600_000),
        },
      }),
    ]);
    await this.mail.sendVerificationEmail(user.email, user.name, token);
  }

  private async findUsableResetToken(token: string) {
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: { select: { isActive: true } } },
    });
    if (!record || record.usedAt || !record.user.isActive) {
      throw this.tokenInvalid('This reset link is invalid or has already been used.');
    }
    if (record.expiresAt <= new Date()) {
      throw new BadRequestException(apiError(ErrorCode.TOKEN_EXPIRED, 'This reset link has expired. Please request a new one.'));
    }
    return record;
  }

  private tokenInvalid(message: string) {
    return new BadRequestException(apiError(ErrorCode.TOKEN_INVALID, message));
  }

  private assertPasswordsMatch(password: string, confirm: string) {
    if (password !== confirm) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_FAILED,
        message: 'Passwords do not match.',
        errors: { confirmPassword: ['Passwords do not match'] },
      });
    }
  }
}
