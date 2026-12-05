import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma, Role, TemplateStatus } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';
import { MailService } from '../src/mail/mail.service';
import { PasswordService } from '../src/auth/password.service';
import { starterKitFor } from '../src/site/starter-kits';
import { DEFAULT_THEME } from '../src/site/site.constants';

export const STRONG_PASSWORD = 'Celebrate2026';
export const XHR = { 'X-Requested-With': 'XMLHttpRequest' };

export interface TestContext {
  app: INestApplication;
  prisma: PrismaService;
  mail: MailService;
  http: () => ReturnType<typeof request>;
}

export async function createTestApp(): Promise<TestContext> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return {
    app,
    prisma: app.get(PrismaService),
    mail: app.get(MailService),
    http: () => request(app.getHttpServer()),
  };
}

export async function resetDatabase(prisma: PrismaService) {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE rsvp_responses, guests, media, invitations, request_activities, template_requests, events, template_fields, template_sections, templates, categories, platform_settings, refresh_tokens, sessions, password_reset_tokens, email_verification_tokens, users RESTART IDENTITY CASCADE',
  );
}

/** Extracts a token from the most recent captured email link. */
export function lastMailToken(mail: MailService, to: string): string {
  const msg = [...mail.getOutbox()].reverse().find((m) => m.to === to);
  if (!msg?.link) throw new Error(`No email captured for ${to}`);
  return new URL(msg.link).searchParams.get('token')!;
}

/** Returns the raw `name=value` refresh cookie from a response. */
export function refreshCookie(res: request.Response): string | undefined {
  const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
  const cookie = raw?.find((c) => c.startsWith('vv_rt='));
  return cookie?.split(';')[0];
}

export async function registerCustomer(ctx: TestContext, email: string, name = 'Test Customer', verify = true) {
  await ctx
    .http()
    .post('/api/auth/register')
    .send({ name, email, password: STRONG_PASSWORD, confirmPassword: STRONG_PASSWORD, acceptTerms: true })
    .expect(201);
  if (verify) {
    await ctx.http().post('/api/auth/verify-email').send({ token: lastMailToken(ctx.mail, email) }).expect(200);
  }
}

export async function createAdmin(ctx: TestContext, email = 'admin@test.local') {
  const passwords = ctx.app.get(PasswordService);
  await ctx.prisma.user.create({
    data: { name: 'Admin', email, role: Role.ADMIN, emailVerified: true, passwordHash: await passwords.hash(STRONG_PASSWORD) },
  });
}

export async function login(ctx: TestContext, email: string, password = STRONG_PASSWORD) {
  const res = await ctx.http().post('/api/auth/login').send({ email, password }).expect(200);
  return { accessToken: res.body.accessToken as string, cookie: refreshCookie(res)!, body: res.body };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Creates (or reuses) a system category and a PUBLISHED template built from its starter kit. */
export async function seedTemplate(ctx: TestContext, slug = 'elegant-test', category = 'wedding', settings: object = {}) {
  const cat = await ctx.prisma.category.upsert({
    where: { slug: category },
    create: { slug: category, name: category[0].toUpperCase() + category.slice(1), isSystem: true },
    update: {},
  });
  const kit = starterKitFor(category);
  const json = (v: unknown) => v as Prisma.InputJsonValue;
  return ctx.prisma.template.create({
    data: {
      slug, name: `Template ${slug}`, categoryId: cat.id, status: TemplateStatus.PUBLISHED, theme: json(DEFAULT_THEME), settings: json(settings), sampleData: json(kit.sample),
      sections: { create: kit.sections.map((s, i) => ({ type: s.type, title: s.title ?? null, subtitle: s.subtitle ?? null, body: s.body ?? null, isEnabled: s.isEnabled ?? true, customerCanHide: s.customerCanHide ?? false, sortOrder: i })) },
      fields: { create: kit.fields.map((f, i) => ({ key: f.key, label: f.label, type: f.type, isRequired: f.isRequired ?? false, isEditable: f.isEditable ?? true, isVisible: f.isVisible ?? true, defaultValue: f.defaultValue === undefined ? Prisma.DbNull : json(f.defaultValue), validation: json(f.validation ?? {}), options: json(f.options ?? []), sortOrder: i })) },
    },
    include: { sections: true, fields: true },
  });
}

/** Customer requests the template, admin approves, customer creates the invitation. Returns the invitation body. */
export async function approvedInvitation(ctx: TestContext, customer: string, admin: string, templateId: string, title = 'Our Wedding', details: object = {}) {
  const req = await ctx.http().post('/api/template-requests').set(bearer(customer))
    .send({ templateId, eventTitle: title, venue: 'Grand Palace', details }).expect(201);
  await ctx.http().patch(`/api/admin/template-requests/${req.body.id}/status`).set(bearer(admin)).send({ status: 'APPROVED' }).expect(200);
  const inv = await ctx.http().post('/api/invitations').set(bearer(customer)).send({ requestId: req.body.id }).expect(201);
  return { requestId: req.body.id as string, invitation: inv.body };
}
