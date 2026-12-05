import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { APP_CONFIG, AppConfig } from '../config/configuration';

export interface OutgoingMail {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Primary action link, kept for the dev outbox / tests. */
  link?: string;
}

/**
 * Email delivery.
 *  - MAIL_TRANSPORT=smtp    → real delivery via SMTP (nodemailer).
 *  - MAIL_TRANSPORT=console → DEVELOPMENT FALLBACK. Nothing is sent. The message
 *    and its link are written to the server log with a clear "NOT SENT" banner
 *    and kept in an in-memory outbox (used by automated tests).
 *    The console transport is refused in production by design.
 */
@Injectable()
export class MailService implements OnApplicationBootstrap {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter?: nodemailer.Transporter;
  private readonly outbox: OutgoingMail[] = [];

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    if (config.mail.transport === 'smtp') {
      const { host, port, secure, user, pass } = config.mail.smtp;
      this.transporter = nodemailer.createTransport({ host, port, secure, auth: user ? { user, pass } : undefined });
    } else if (config.isProduction) {
      throw new Error('MAIL_TRANSPORT=console is not allowed in production. Configure SMTP.');
    }
  }

  /**
   * Checks the SMTP login once at startup and says clearly in the log whether
   * email will work. Never stops the API: a mail outage must not take sign-in down.
   */
  async onApplicationBootstrap(): Promise<void> {
    if (!this.transporter || process.env.NODE_ENV === 'test') return;
    const { host, port } = this.config.mail.smtp;
    try {
      await this.transporter.verify();
      this.logger.log(`SMTP ready — emails will be sent through ${host}:${port}`);
    } catch (err) {
      this.logger.error(`SMTP check failed for ${host}:${port} — emails will NOT be delivered: ${(err as Error).message}`);
    }
  }

  get isDeliveryConfigured(): boolean {
    return !!this.transporter;
  }

  async send(mail: OutgoingMail): Promise<void> {
    if (this.transporter) {
      try {
        await this.transporter.sendMail({ from: this.config.mail.from, ...mail });
      } catch (err) {
        // Never leak delivery failures to the caller (prevents account enumeration via errors).
        this.logger.error(`Failed to send "${mail.subject}" to ${mail.to}: ${(err as Error).message}`);
      }
      return;
    }

    this.outbox.push(mail);
    if (this.outbox.length > 50) this.outbox.shift();
    if (this.config.nodeEnv !== 'test') {
      this.logger.warn(
        [
          '',
          '┌─ DEV MAIL (console transport) — THIS EMAIL WAS NOT SENT ─────────',
          `│ To:      ${mail.to}`,
          `│ Subject: ${mail.subject}`,
          `│ Link:    ${mail.link ?? '(none)'}`,
          '└─ Configure MAIL_TRANSPORT=smtp to deliver real email ────────────',
        ].join('\n'),
      );
    }
  }

  /** Dev/test only: messages captured by the console transport. */
  getOutbox(): readonly OutgoingMail[] {
    return this.outbox;
  }

  clearOutbox() {
    this.outbox.length = 0;
  }

  // ---- Templates -----------------------------------------------------------

  async sendVerificationEmail(to: string, name: string, token: string) {
    const link = `${this.config.frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
    const hours = this.config.tokens.emailVerificationTtlHours;
    await this.send({
      to,
      link,
      subject: 'Confirm your email — InviteAura',
      text: `Hi ${name},\n\nWelcome to InviteAura. Confirm your email address:\n${link}\n\nThis link expires in ${hours} hours.`,
      html: this.layout(`Hi ${this.esc(name)},`, 'Welcome to InviteAura. Please confirm your email address to activate your account.', 'Confirm email', link, `This link expires in ${hours} hours.`),
    });
  }

  async sendPasswordResetEmail(to: string, name: string, token: string) {
    const link = `${this.config.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
    const minutes = this.config.tokens.passwordResetTtlMinutes;
    await this.send({
      to,
      link,
      subject: 'Reset your password — InviteAura',
      text: `Hi ${name},\n\nWe received a request to reset your password:\n${link}\n\nThis link expires in ${minutes} minutes and can be used once. If you didn't ask for this, you can ignore this email.`,
      html: this.layout(`Hi ${this.esc(name)},`, 'We received a request to reset your password.', 'Reset password', link, `This link expires in ${minutes} minutes and can be used once. If you didn't request it, ignore this email.`),
    });
  }

  /** Workflow notifications (new request, delivered, messages). */
  async sendNotification(to: string, name: string, subject: string, body: string, path: string) {
    const link = `${this.config.frontendUrl}${path}`;
    await this.send({
      to,
      link,
      subject: `${subject} — InviteAura`,
      text: `Hi ${name},\n\n${body}\n\nOpen: ${link}`,
      html: this.layout(`Hi ${this.esc(name)},`, this.esc(body).replace(/\n/g, '<br>'), 'Open InviteAura', link, 'You receive this because you have an account on InviteAura.'),
    });
  }

  private esc(s: string) {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
  }

  private layout(greeting: string, body: string, cta: string, link: string, footnote: string) {
    return `<div style="background:#FAF5F3;padding:40px 16px;font-family:Inter,Arial,sans-serif;color:#3F1219">
  <div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid #EEDFDF;border-radius:16px;padding:40px">
    <p style="font-family:'Playfair Display',Georgia,serif;font-size:22px;margin:0 0 24px">InviteAura</p>
    <p>${greeting}</p><p>${body}</p>
    <p style="margin:32px 0"><a href="${link}" style="background:#7A1F2E;color:#FFF7F5;padding:12px 24px;border-radius:999px;text-decoration:none">${cta}</a></p>
    <p style="font-size:13px;color:#8C7175">${footnote}</p>
  </div></div>`;
  }
}
