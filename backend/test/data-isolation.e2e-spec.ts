import { approvedInvitation, bearer, createAdmin, createTestApp, login, registerCustomer, resetDatabase, seedTemplate, TestContext } from './helpers';

/**
 * Customer data isolation: every customer-owned resource (requests, events,
 * invitations, guests, RSVP data, media) is invisible to other customers.
 * Foreign ids answer 404 (not 403) so ids cannot be probed.
 */
describe('Customer data isolation (e2e)', () => {
  let ctx: TestContext;
  let tokenA: string;
  let tokenB: string;
  let eventB: string;
  let invitationB: string;
  let requestB: string;
  let templateId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await createAdmin(ctx);
    await registerCustomer(ctx, 'a@test.local', 'Customer A');
    await registerCustomer(ctx, 'b@test.local', 'Customer B');
    tokenA = (await login(ctx, 'a@test.local')).accessToken;
    tokenB = (await login(ctx, 'b@test.local')).accessToken;
    const admin = (await login(ctx, 'admin@test.local')).accessToken;
    templateId = (await seedTemplate(ctx, 'iso-template')).id;

    const flow = await approvedInvitation(ctx, tokenB, admin, templateId, "B's Wedding");
    requestB = flow.requestId;
    invitationB = flow.invitation.id;
    eventB = flow.invitation.event.id;
    await ctx.http().post(`/api/events/${eventB}/guests`).set(bearer(tokenB)).send({ name: 'Guest One', email: 'g1@x.com' }).expect(201);
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  it('owner can read their own event, guests and RSVP stats', async () => {
    await ctx.http().get(`/api/events/${eventB}`).set(bearer(tokenB)).expect(200);
    const guests = await ctx.http().get(`/api/events/${eventB}/guests`).set(bearer(tokenB)).expect(200);
    expect(guests.body).toHaveLength(1);
    const stats = await ctx.http().get(`/api/events/${eventB}/rsvp-stats`).set(bearer(tokenB)).expect(200);
    expect(stats.body).toMatchObject({ totalGuests: 1, byStatus: { PENDING: 1 } });
  });

  it("Customer A cannot access Customer B's event (404, not 403 — no ID probing)", async () => {
    const res = await ctx.http().get(`/api/events/${eventB}`).set(bearer(tokenA)).expect(404);
    expect(res.body.code).toBe('NOT_FOUND');
    await ctx.http().patch(`/api/events/${eventB}`).set(bearer(tokenA)).send({ title: 'Hijacked' }).expect(404);
    await ctx.http().delete(`/api/events/${eventB}`).set(bearer(tokenA)).expect(404);
  });

  it("Customer A cannot read or modify B's guests, responses or stats", async () => {
    await ctx.http().get(`/api/events/${eventB}/guests`).set(bearer(tokenA)).expect(404);
    await ctx.http().post(`/api/events/${eventB}/guests`).set(bearer(tokenA)).send({ name: 'Intruder' }).expect(404);
    await ctx.http().get(`/api/events/${eventB}/rsvp-stats`).set(bearer(tokenA)).expect(404);
    await ctx.http().get(`/api/events/${eventB}/responses`).set(bearer(tokenA)).expect(404);
    expect(await ctx.prisma.guest.count({ where: { eventId: eventB } })).toBe(1);
  });

  it("Customer A cannot read, edit, preview or publish B's invitation", async () => {
    await ctx.http().get(`/api/invitations/${invitationB}`).set(bearer(tokenA)).expect(404);
    await ctx.http().patch(`/api/invitations/${invitationB}`).set(bearer(tokenA)).send({ values: { brideName: 'Hacked' } }).expect(404);
    await ctx.http().get(`/api/invitations/${invitationB}/preview`).set(bearer(tokenA)).expect(404);
    await ctx.http().post(`/api/invitations/${invitationB}/publish`).set(bearer(tokenA)).expect(404);
  });

  it("Customer A cannot see or act on B's template request, nor create an invitation from it", async () => {
    await ctx.http().get(`/api/template-requests/${requestB}`).set(bearer(tokenA)).expect(404);
    await ctx.http().post(`/api/template-requests/${requestB}/cancel`).set(bearer(tokenA)).expect(404);
    await ctx.http().post('/api/invitations').set(bearer(tokenA)).send({ requestId: requestB }).expect(404);
  });

  it("Customer A cannot upload to or list B's media", async () => {
    await ctx.http().get(`/api/events/${eventB}/media`).set(bearer(tokenA)).expect(404);
    await ctx.http().post(`/api/events/${eventB}/media`).set(bearer(tokenA)).attach('file', Buffer.from('x'), 'x.png').expect(404);
  });

  it("A's lists never include B's data", async () => {
    expect((await ctx.http().get('/api/events').set(bearer(tokenA)).expect(200)).body).toEqual([]);
    expect((await ctx.http().get('/api/invitations').set(bearer(tokenA)).expect(200)).body).toEqual([]);
    expect((await ctx.http().get('/api/template-requests').set(bearer(tokenA)).expect(200)).body).toEqual([]);
  });

  it('a client-supplied owner / customer id is rejected; ownership always comes from the token', async () => {
    const bId = (await ctx.prisma.user.findUniqueOrThrow({ where: { email: 'b@test.local' } })).id;
    const res = await ctx.http().post('/api/template-requests').set(bearer(tokenA)).send({ templateId, eventTitle: 'Sneaky', customerId: bId }).expect(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    await ctx.http().patch(`/api/invitations/${invitationB}`).set(bearer(tokenB)).send({ eventId: 'x' }).expect(400);
  });

  it('malformed ids return 404 rather than a server error', async () => {
    await ctx.http().get('/api/events/not-a-uuid').set(bearer(tokenA)).expect(404);
    await ctx.http().get('/api/invitations/not-a-uuid').set(bearer(tokenA)).expect(404);
    await ctx.http().get('/api/template-requests/not-a-uuid').set(bearer(tokenA)).expect(404);
  });

  it("customer dashboard and analytics only count the caller's own data", async () => {
    const a = await ctx.http().get('/api/customer/dashboard').set(bearer(tokenA)).expect(200);
    expect(a.body.stats).toMatchObject({ events: 0, guests: 0, invitations: 0 });
    const b = await ctx.http().get('/api/customer/dashboard').set(bearer(tokenB)).expect(200);
    expect(b.body.stats).toMatchObject({ events: 1, guests: 1, invitations: 1 });
    await ctx.http().get(`/api/customer/analytics?eventId=${eventB}`).set(bearer(tokenA)).expect(404);
  });
});
