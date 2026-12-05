import { createTestApp, resetDatabase, TestContext } from './helpers';

describe('Rate limiting (e2e)', () => {
  let ctx: TestContext;
  const original = process.env.RATE_LIMIT_AUTH;

  beforeAll(async () => {
    process.env.RATE_LIMIT_AUTH = '3';
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
  });
  afterAll(async () => {
    process.env.RATE_LIMIT_AUTH = original;
    await ctx.app.close();
  });

  it('throttles repeated login attempts with 429 RATE_LIMITED', async () => {
    const attempt = () => ctx.http().post('/api/auth/login').send({ email: 'x@test.local', password: 'Whatever2026' });
    for (let i = 0; i < 3; i++) expect((await attempt()).status).toBe(401);
    const res = await attempt();
    expect(res.status).toBe(429);
    expect(res.body.code).toBe('RATE_LIMITED');
  });
});
