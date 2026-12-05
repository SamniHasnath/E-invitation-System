import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { APP_CONFIG, AppConfig } from '../config/configuration';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CsrfHeaderGuard } from '../common/guards/csrf-header.guard';
import { AuthUser } from '../common/types/auth-user';
import { AuthService } from './auth.service';
import { AuthThrottle } from './auth-throttle.decorator';
import { IssuedTokens } from './session.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { EmailDto } from './dto/email.dto';
import { TokenDto } from './dto/token.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto, UpdateProfileDto } from './dto/profile.dto';

/**
 * Token transport:
 *  - access token  → JSON body; the SPA keeps it in memory only.
 *  - refresh token → HTTP-only, SameSite cookie scoped to /api/auth;
 *                    JavaScript can never read it.
 */
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Public()
  @AuthThrottle()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @AuthThrottle()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { user, tokens } = await this.auth.login(dto, this.meta(req));
    this.setRefreshCookie(res, tokens);
    return { user, accessToken: tokens.accessToken, expiresIn: tokens.expiresIn };
  }

  /**
   * Uses the general rate limit, not the strict auth one: refresh tokens are
   * 384-bit random values (not guessable), and every page load calls this.
   */
  @Public()
  @UseGuards(CsrfHeaderGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      const { user, tokens } = await this.auth.refresh(this.readRefreshCookie(req), this.meta(req));
      this.setRefreshCookie(res, tokens);
      return { user, accessToken: tokens.accessToken, expiresIn: tokens.expiresIn };
    } catch (err) {
      this.clearRefreshCookie(res);
      throw err;
    }
  }

  /** Public so a user with an expired access token can still log out cleanly. */
  @Public()
  @UseGuards(CsrfHeaderGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(this.readRefreshCookie(req));
    this.clearRefreshCookie(res);
    return { message: 'You have been signed out.' };
  }

  /** Sign out of every device. */
  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  async logoutAll(@CurrentUser() user: AuthUser, @Res({ passthrough: true }) res: Response) {
    await this.auth.logoutAll(user.id);
    this.clearRefreshCookie(res);
    return { message: 'You have been signed out on all devices.' };
  }

  @Get('me')
  async me(@CurrentUser() user: AuthUser) {
    return { user: await this.auth.me(user.id) };
  }

  @Patch('me')
  async updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return { user: await this.auth.updateProfile(user.id, dto.name) };
  }

  @AuthThrottle()
  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  changePassword(@CurrentUser() user: AuthUser, @Body() dto: ChangePasswordDto) {
    return this.auth.changePassword(user.id, user.sessionId, dto.currentPassword, dto.password, dto.confirmPassword);
  }

  @Public()
  @AuthThrottle()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() dto: EmailDto) {
    return this.auth.forgotPassword(dto.email);
  }

  @Public()
  @AuthThrottle()
  @Post('reset-password/validate')
  @HttpCode(HttpStatus.OK)
  validateResetToken(@Body() dto: TokenDto) {
    return this.auth.validateResetToken(dto.token);
  }

  @Public()
  @AuthThrottle()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @Public()
  @AuthThrottle()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  verifyEmail(@Body() dto: TokenDto) {
    return this.auth.verifyEmail(dto.token);
  }

  @Public()
  @AuthThrottle()
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  resendVerification(@Body() dto: EmailDto) {
    return this.auth.resendVerification(dto.email);
  }

  // ---------------------------------------------------------------- cookies

  private cookieOptions() {
    return {
      httpOnly: true,
      secure: this.config.cookie.secure,
      sameSite: this.config.cookie.sameSite,
      domain: this.config.cookie.domain,
      path: '/api/auth',
    } as const;
  }

  private setRefreshCookie(res: Response, tokens: IssuedTokens) {
    res.cookie(this.config.refresh.cookieName, tokens.refreshToken, {
      ...this.cookieOptions(),
      expires: tokens.refreshExpiresAt,
    });
  }

  private clearRefreshCookie(res: Response) {
    res.clearCookie(this.config.refresh.cookieName, this.cookieOptions());
  }

  private readRefreshCookie(req: Request): string | undefined {
    const value = req.cookies?.[this.config.refresh.cookieName];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  }

  private meta(req: Request) {
    return { userAgent: req.headers['user-agent'], ipAddress: req.ip };
  }
}
