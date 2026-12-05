import { bearer, createAdmin, createTestApp, login, registerCustomer, resetDatabase, TestContext } from './helpers';

describe('Role-based access control (e2e)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let customerToken: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await createAdmin(ctx, 'admin@test.local');
    await registerCustomer(ctx, 'cust@test.local', 'Customer');
    adminToken = (await login(ctx, 'admin@test.local')).accessToken;
    customerToken = (await login(ctx, 'cust@test.local')).accessToken;
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  const adminEndpoints = ['/api/admin/dashboard', '/api/admin/customers'];
  const customerEndpoints = ['/api/customer/dashboard', '/api/events'];

  it('login reports the role used for frontend routing', async () => {
    expect((await login(ctx, 'admin@test.local')).body.user.role).toBe('ADMIN');
    expect((await login(ctx, 'cust@test.local')).body.user.role).toBe('CUSTOMER');
  });

  it.each(adminEndpoints)('admin can access %s', async (url) => {
    await ctx.http().get(url).set(bearer(adminToken)).expect(200);
  });

  it.each(adminEndpoints)('customer is forbidden from %s', async (url) => {
    const res = await ctx.http().get(url).set(bearer(customerToken)).expect(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it.each([...adminEndpoints, ...customerEndpoints])('unauthenticated request to %s is rejected', async (url) => {
    const res = await ctx.http().get(url).expect(401);
    expect(res.body.code).toBe('UNAUTHENTICATED');
  });

  it.each(customerEndpoints)('customer can access %s', async (url) => {
    await ctx.http().get(url).set(bearer(customerToken)).expect(200);
  });

  it.each(customerEndpoints)('admin is rejected from customer-only %s', async (url) => {
    await ctx.http().get(url).set(bearer(adminToken)).expect(403);
  });

  it('admin customer list never exposes password hashes', async () => {
    const res = await ctx.http().get('/api/admin/customers').set(bearer(adminToken)).expect(200);
    expect(res.body.total).toBe(1);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|password_hash|argon2/);
  });

  it('a forged token with role=ADMIN in its claims cannot escalate (DB role wins)', async () => {
    // Re-sign a customer's claims with a different role using the wrong secret → rejected outright.
    const [h, p] = customerToken.split('.');
    const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
    const forged = `${h}.${Buffer.from(JSON.stringify({ ...payload, role: 'ADMIN' })).toString('base64url')}.invalidsig`;
    await ctx.http().get('/api/admin/dashboard').set(bearer(forged)).expect(401);
  });

  it('role changes take effect immediately because the DB role is authoritative', async () => {
    await registerCustomer(ctx, 'demoted@test.local', 'Soon Admin');
    const { accessToken } = await login(ctx, 'demoted@test.local');
    await ctx.http().get('/api/customer/dashboard').set(bearer(accessToken)).expect(200);
    await ctx.prisma.user.update({ where: { email: 'demoted@test.local' }, data: { role: 'ADMIN' } });
    await ctx.http().get('/api/customer/dashboard').set(bearer(accessToken)).expect(403);
  });
});
