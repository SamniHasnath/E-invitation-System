import { approvedInvitation, bearer, createAdmin, createTestApp, login, registerCustomer, resetDatabase, seedTemplate, TestContext } from './helpers';

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000000000200015e2b5c070000000049454e44ae426082', 'hex');
const inDays = (d: number) => new Date(Date.now() + d * 864e5).toISOString();
const tokenOf = (url: string) => decodeURIComponent(new URL(url).searchParams.get('g')!);

describe('Website-template invitation platform (e2e)', () => {
  let ctx: TestContext;
  let admin: string;
  let custA: string;
  let custB: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.prisma);
    await createAdmin(ctx, 'admin@test.local');
    await registerCustomer(ctx, 'a@test.local', 'Customer A');
    await registerCustomer(ctx, 'b@test.local', 'Customer B');
    admin = (await login(ctx, 'admin@test.local')).accessToken;
    custA = (await login(ctx, 'a@test.local')).accessToken;
    custB = (await login(ctx, 'b@test.local')).accessToken;
  });
  afterAll(() => ctx.app.close());

  // ====================================================== ADMIN: CATALOGUE
  describe('Admin: categories, template library and builder', () => {
    let categoryId: string;
    let templateId: string;

    it('protects the five system categories', async () => {
      await seedTemplate(ctx, 'bootstrap-wedding', 'wedding');
      const wedding = await ctx.prisma.category.findUniqueOrThrow({ where: { slug: 'wedding' } });
      categoryId = wedding.id;
      await ctx.http().delete(`/api/admin/categories/${wedding.id}`).set(bearer(admin)).expect(409);
      await ctx.http().patch(`/api/admin/categories/${wedding.id}`).set(bearer(admin)).send({ slug: 'weddings' }).expect(409);
      await ctx.http().patch(`/api/admin/categories/${wedding.id}`).set(bearer(admin)).send({ isActive: false }).expect(409);
      await ctx.http().patch(`/api/admin/categories/${wedding.id}`).set(bearer(admin)).send({ description: 'Big days', display: { accent: '#B8894D' } }).expect(200);
      const custom = await ctx.http().post('/api/admin/categories').set(bearer(admin)).send({ name: 'Graduation' }).expect(201);
      expect(custom.body).toMatchObject({ slug: 'graduation', isSystem: false });
      await ctx.http().delete(`/api/admin/categories/${custom.body.id}`).set(bearer(admin)).expect(204);
      await ctx.http().post('/api/admin/categories').set(bearer(custA)).send({ name: 'Hack' }).expect(403);
    });

    it('creates a DRAFT template with the category starter website (sections + fields)', async () => {
      const res = await ctx.http().post('/api/admin/templates').set(bearer(admin))
        .send({ name: 'Elegant Bloom', categoryId, style: 'Floral Wedding', theme: { preset: 'floral', decoration: 'florals', primary: '#6b4a4e' } }).expect(201);
      templateId = res.body.id;
      expect(res.body.status).toBe('DRAFT');
      expect(res.body.theme.primary).toBe('#6B4A4E');
      expect(res.body.sections.map((s: { type: string }) => s.type)).toEqual(expect.arrayContaining(['HERO', 'COUNTDOWN', 'GALLERY', 'RSVP']));
      expect(res.body.fields.map((f: { key: string }) => f.key)).toEqual(expect.arrayContaining(['brideName', 'groomName', 'eventDate', 'gallery']));

      await ctx.http().post('/api/admin/templates').set(bearer(admin)).send({ name: 'Bad', categoryId, theme: { decoration: 'lasers' } }).expect(400);
      await ctx.http().post('/api/admin/templates').set(bearer(admin)).send({ name: 'Bad', categoryId, theme: { primary: 'red' } }).expect(400);
    });

    it('drafts are hidden from customers; previews work for admins', async () => {
      expect((await ctx.http().get('/api/templates').set(bearer(custA)).expect(200)).body.map((t: { id: string }) => t.id)).not.toContain(templateId);
      await ctx.http().get(`/api/templates/${templateId}`).set(bearer(custA)).expect(404);
      const preview = await ctx.http().get(`/api/admin/templates/${templateId}/preview`).set(bearer(admin)).expect(200);
      expect(preview.body).toMatchObject({ mode: 'template', values: { brideName: 'Ayesha', groomName: 'Imran' } });
      expect(preview.body.values.eventDate).toBeTruthy();
    });

    it('saves structure atomically: reorders, keeps section ids, validates fields', async () => {
      const t = (await ctx.http().get(`/api/admin/templates/${templateId}`).set(bearer(admin)).expect(200)).body;
      const sections = [...t.sections].reverse().map((s: Record<string, unknown>) => ({ id: s.id, type: s.type, title: s.title, isEnabled: s.isEnabled, customerCanHide: s.customerCanHide, config: s.config, style: s.style }));
      sections.push({ type: 'GIFTS', title: 'Wishing well', isEnabled: true, customerCanHide: true, style: { background: 'alt', animation: 'zoom' } } as never);
      const fields = t.fields.map((f: Record<string, unknown>) => ({ key: f.key, label: f.label, type: f.type, isRequired: f.isRequired, isEditable: f.isEditable, isVisible: f.isVisible, defaultValue: f.defaultValue ?? undefined, options: f.options, validation: f.validation }));
      fields.push({ key: 'colorTheme', label: 'Accent colour', type: 'COLOR', isRequired: false, isEditable: true, isVisible: true, defaultValue: '#AABBCC' });
      const saved = await ctx.http().put(`/api/admin/templates/${templateId}/structure`).set(bearer(admin)).send({ sections, fields }).expect(200);
      expect(saved.body.sections[0].id).toBe(t.sections[t.sections.length - 1].id);
      expect(saved.body.sections).toHaveLength(t.sections.length + 1);

      const bad = (patch: object) => ctx.http().put(`/api/admin/templates/${templateId}/structure`).set(bearer(admin)).send({ sections, fields: [...fields, patch] });
      expect((await bad({ key: 'eventDate', label: 'Dup', type: 'DATETIME', isRequired: false, isEditable: true, isVisible: true })).status).toBe(400);
      expect((await bad({ key: 'venue', label: 'X', type: 'NUMBER', isRequired: false, isEditable: true, isVisible: true })).status).toBe(400);
      expect((await bad({ key: 'pick', label: 'X', type: 'SELECT', isRequired: false, isEditable: true, isVisible: true })).status).toBe(400);
      expect((await bad({ key: 'n', label: 'N', type: 'NUMBER', isRequired: false, isEditable: true, isVisible: true, defaultValue: 'abc' })).status).toBe(400);
      const badStyle = await ctx.http().put(`/api/admin/templates/${templateId}/structure`).set(bearer(admin))
        .send({ sections: [{ type: 'HERO', isEnabled: true, customerCanHide: false, style: { background: 'rainbow' } }], fields });
      expect(badStyle.status).toBe(400);
    });

    it('publishes, duplicates, archives and refuses to delete a used template', async () => {
      await ctx.http().patch(`/api/admin/templates/${templateId}/status`).set(bearer(admin)).send({ status: 'PUBLISHED' }).expect(200);
      const catalogue = await ctx.http().get('/api/templates?category=wedding').set(bearer(custA)).expect(200);
      expect(catalogue.body.map((t: { id: string }) => t.id)).toContain(templateId);
      const detail = await ctx.http().get(`/api/templates/${templateId}`).set(bearer(custA)).expect(200);
      expect(detail.body.preview.sections.length).toBeGreaterThan(5);

      const copy = await ctx.http().post(`/api/admin/templates/${templateId}/duplicate`).set(bearer(admin)).expect(201);
      expect(copy.body).toMatchObject({ status: 'DRAFT', name: 'Elegant Bloom (copy)' });
      expect(copy.body.sections.length).toBeGreaterThan(5);
      await ctx.http().delete(`/api/admin/templates/${copy.body.id}`).set(bearer(admin)).expect(204);

      const list = await ctx.http().get('/api/admin/templates?status=PUBLISHED&q=bloom').set(bearer(admin)).expect(200);
      expect(list.body.items[0]).toMatchObject({ id: templateId, _count: { sections: expect.any(Number) } });
      await ctx.http().patch(`/api/admin/templates/${templateId}/status`).set(bearer(custA)).send({ status: 'ARCHIVED' }).expect(403);
    });
  });

  // ============================== FREE PREVIEW → CUSTOMIZE DESIGN (no approval)
  describe('Live preview and customize design', () => {
    let templateId: string;

    beforeAll(async () => {
      templateId = (await seedTemplate(ctx, 'bloom-direct')).id;
    });

    it('anyone can browse and live-preview published templates without signing in', async () => {
      const list = await ctx.http().get('/api/templates').expect(200);
      expect(list.body.map((t: { id: string }) => t.id)).toContain(templateId);
      const detail = await ctx.http().get(`/api/templates/${templateId}`).expect(200);
      expect(detail.body.preview.sections.length).toBeGreaterThan(0);
      await ctx.http().get('/api/categories').expect(200);
    });

    it('a customer creates their own website straight from a template', async () => {
      await ctx.http().post('/api/invitations').send({ templateId }).expect(401);
      await ctx.http().post('/api/invitations').set(bearer(admin)).send({ templateId }).expect(403);
      await ctx.http().post('/api/invitations').set(bearer(custA)).send({}).expect(400);
      const draft = await ctx.prisma.template.create({ data: { name: 'Hidden direct', slug: 'hidden-direct', theme: {}, status: 'DRAFT' } });
      await ctx.http().post('/api/invitations').set(bearer(custA)).send({ templateId: draft.id }).expect(404);

      const inv = await ctx.http().post('/api/invitations').set(bearer(custA)).send({ templateId }).expect(201);
      expect(inv.body).toMatchObject({ status: 'DRAFT', template: { id: templateId } });
      expect(inv.body.slug).toMatch(/^[a-z0-9-]+$/);
      // only the owner can see it
      await ctx.http().get(`/api/invitations/${inv.body.id}`).set(bearer(custB)).expect(404);
      await ctx.http().get(`/api/invitations/${inv.body.id}/preview`).set(bearer(custA)).expect(200);
    });

    it('editing is free, publishing a priced template needs the (demo) payment', async () => {
      await ctx.prisma.template.update({ where: { id: templateId }, data: { price: 1499 } });
      const inv = (await ctx.http().post('/api/invitations').set(bearer(custA)).send({ templateId }).expect(201)).body;
      expect(inv.payment).toMatchObject({ price: 1499, paid: false, receipt: null });

      await ctx.http().patch(`/api/invitations/${inv.id}`).set(bearer(custA)).send({ values: { title: 'Our big day' } }).expect(200);
      const blocked = await ctx.http().post(`/api/invitations/${inv.id}/publish`).set(bearer(custA)).expect(402);
      expect(blocked.body.code).toBe('PAYMENT_REQUIRED');

      const card = { cardName: 'Test Customer', cardNumber: '4242 4242 4242 4242', expiry: '12/49', cvc: '123' };
      await ctx.http().post(`/api/invitations/${inv.id}/pay`).set(bearer(custB)).send(card).expect(404);
      await ctx.http().post(`/api/invitations/${inv.id}/pay`).set(bearer(custA)).send({ ...card, cardNumber: '4242 4242 4242 4241' }).expect(400);
      await ctx.http().post(`/api/invitations/${inv.id}/pay`).set(bearer(custA)).send({ ...card, expiry: '01/20' }).expect(400);
      const declined = await ctx.http().post(`/api/invitations/${inv.id}/pay`).set(bearer(custA)).send({ ...card, cardNumber: '4000 0000 0000 0002' }).expect(402);
      expect(declined.body.code).toBe('PAYMENT_DECLINED');

      const paid = await ctx.http().post(`/api/invitations/${inv.id}/pay`).set(bearer(custA)).send(card).expect(200);
      expect(paid.body).toMatchObject({ status: 'PUBLISHED', payment: { paid: true, receipt: { amount: 1499, cardLast4: '4242', method: 'DEMO_CARD' } } });
      // paying again never charges twice
      await ctx.http().post(`/api/invitations/${inv.id}/pay`).set(bearer(custA)).send(card).expect(200);
      expect(await ctx.prisma.payment.count({ where: { invitationId: inv.id } })).toBe(1);
      // once paid, unpublish / publish is free
      await ctx.http().post(`/api/invitations/${inv.id}/unpublish`).set(bearer(custA)).expect(200);
      await ctx.http().post(`/api/invitations/${inv.id}/publish`).set(bearer(custA)).expect(200);

      // admin payments page
      await ctx.http().get('/api/admin/payments').set(bearer(custA)).expect(403);
      const list = await ctx.http().get(`/api/admin/payments?q=${paid.body.payment.receipt.reference}`).set(bearer(admin)).expect(200);
      expect(list.body.total).toBe(1);
      expect(list.body.items[0]).toMatchObject({ amount: 1499, status: 'SUCCEEDED', invitation: { id: inv.id } });
      expect(list.body.summary).toMatchObject({ paymentsEnabled: true, revenue: [expect.objectContaining({ amount: 1499, payments: 1 })] });

      // switch off: priced templates become free to publish; back on: price applies again
      const second = (await ctx.http().post('/api/invitations').set(bearer(custA)).send({ templateId }).expect(201)).body;
      await ctx.http().patch(`/api/invitations/${second.id}`).set(bearer(custA)).send({ values: { title: 'Second day' } }).expect(200);
      await ctx.http().put('/api/admin/settings').set(bearer(admin)).send({ paymentsEnabled: false }).expect(200);
      expect((await ctx.http().get(`/api/templates/${templateId}`).expect(200)).body.price).toBe(0);
      await ctx.http().post(`/api/invitations/${second.id}/publish`).set(bearer(custA)).expect(200);
      await ctx.http().put('/api/admin/settings').set(bearer(admin)).send({ paymentsEnabled: true }).expect(200);
      expect((await ctx.http().get(`/api/templates/${templateId}`).expect(200)).body.price).toBe(1499);
      await ctx.prisma.template.update({ where: { id: templateId }, data: { price: 0 } });
    });
  });

  // ========================================== REQUEST → APPROVAL → INVITATION (legacy)
  describe('Template requests and approval workflow', () => {
    let templateId: string;
    let requestId: string;

    beforeAll(async () => {
      templateId = (await seedTemplate(ctx, 'bloom-flow')).id;
    });

    it('customer requests a published template; review fields are rejected', async () => {
      await ctx.http().post('/api/template-requests').set(bearer(custA)).send({ templateId, eventTitle: 'X', status: 'APPROVED' }).expect(400);
      const draft = await ctx.prisma.template.create({ data: { name: 'Hidden', slug: 'hidden', theme: {}, status: 'DRAFT' } });
      await ctx.http().post('/api/template-requests').set(bearer(custA)).send({ templateId: draft.id, eventTitle: 'X' }).expect(400);

      const res = await ctx.http().post('/api/template-requests').set(bearer(custA))
        .send({ templateId, eventTitle: 'Ayesha & Imran', eventDate: inDays(90), venue: 'Grand Palace', guestEstimate: 150, contactPhone: '+94 77 1234567', specialRequirements: 'Gold accents please', details: { brideName: 'Ayesha', groomName: 'Imran' } })
        .expect(201);
      requestId = res.body.id;
      expect(res.body).toMatchObject({ status: 'PENDING', eventId: null });
    });

    it('an unapproved request cannot become an invitation (backend-enforced)', async () => {
      const res = await ctx.http().post('/api/invitations').set(bearer(custA)).send({ requestId }).expect(409);
      expect(res.body.message).toMatch(/not been approved/);
    });

    it('admin lists, filters and asks for more information (note required)', async () => {
      const list = await ctx.http().get('/api/admin/template-requests?status=PENDING').set(bearer(admin)).expect(200);
      expect(list.body.items.map((r: { id: string }) => r.id)).toContain(requestId);
      expect(list.body.counts.PENDING).toBeGreaterThan(0);
      await ctx.http().patch(`/api/admin/template-requests/${requestId}/status`).set(bearer(admin)).send({ status: 'NEEDS_INFORMATION' }).expect(400);
      await ctx.http().patch(`/api/admin/template-requests/${requestId}/status`).set(bearer(admin)).send({ status: 'NEEDS_INFORMATION', message: 'Which city?' }).expect(200);
      await ctx.http().post(`/api/admin/template-requests/${requestId}/notes`).set(bearer(admin)).send({ message: 'VIP customer — internal' }).expect(201);
    });

    it('customer sees feedback (not internal notes) and replies, which re-opens the request', async () => {
      const mine = await ctx.http().get(`/api/template-requests/${requestId}`).set(bearer(custA)).expect(200);
      expect(mine.body).toMatchObject({ status: 'NEEDS_INFORMATION', responseNote: 'Which city?' });
      expect(JSON.stringify(mine.body.activities)).not.toContain('VIP customer');
      await ctx.http().post(`/api/template-requests/${requestId}/messages`).set(bearer(custA)).send({ message: 'Colombo' }).expect(201);
      expect((await ctx.http().get(`/api/template-requests/${requestId}`).set(bearer(custA))).body.status).toBe('PENDING');
      const adminView = await ctx.http().get(`/api/admin/template-requests/${requestId}`).set(bearer(admin)).expect(200);
      expect(JSON.stringify(adminView.body.activities)).toContain('VIP customer');
    });

    it('enforces the state machine and approves', async () => {
      await ctx.http().patch(`/api/admin/template-requests/${requestId}/status`).set(bearer(admin)).send({ status: 'APPROVED' }).expect(200);
      await ctx.http().patch(`/api/admin/template-requests/${requestId}/status`).set(bearer(admin)).send({ status: 'NEEDS_INFORMATION', message: 'x' }).expect(409);
      await ctx.http().patch(`/api/template-requests/${requestId}`).set(bearer(custA)).send({ eventTitle: 'Changed' }).expect(409);
      await ctx.http().post(`/api/template-requests/${requestId}/cancel`).set(bearer(custA)).expect(409);
      await ctx.http().patch(`/api/admin/template-requests/${requestId}/status`).set(bearer(custA)).send({ status: 'APPROVED' }).expect(403);
    });

    it('creates the event + invitation once (idempotent), prefilled from the request', async () => {
      const first = await ctx.http().post('/api/invitations').set(bearer(custA)).send({ requestId }).expect(201);
      const again = await ctx.http().post('/api/invitations').set(bearer(custA)).send({ requestId }).expect(201);
      expect(again.body.id).toBe(first.body.id);
      expect(first.body).toMatchObject({ status: 'DRAFT', slug: 'ayesha-imran', values: { brideName: 'Ayesha', groomName: 'Imran', venue: 'Grand Palace' } });
      expect(await ctx.prisma.event.count({ where: { request: { id: requestId } } })).toBe(1);
      // An approved request that has been used can no longer be revoked.
      const detail = await ctx.http().get(`/api/admin/template-requests/${requestId}`).set(bearer(admin)).expect(200);
      expect(detail.body.allowedTransitions).not.toContain('REJECTED');
    });

    it('rejection requires a note; customers can cancel pending requests', async () => {
      const r1 = await ctx.http().post('/api/template-requests').set(bearer(custB)).send({ templateId, eventTitle: 'Reject me' }).expect(201);
      await ctx.http().patch(`/api/admin/template-requests/${r1.body.id}/status`).set(bearer(admin)).send({ status: 'REJECTED' }).expect(400);
      await ctx.http().patch(`/api/admin/template-requests/${r1.body.id}/status`).set(bearer(admin)).send({ status: 'REJECTED', message: 'Date unavailable' }).expect(200);
      await ctx.http().post('/api/invitations').set(bearer(custB)).send({ requestId: r1.body.id }).expect(409);
      const r2 = await ctx.http().post('/api/template-requests').set(bearer(custB)).send({ templateId, eventTitle: 'Cancel me' }).expect(201);
      const cancelled = await ctx.http().post(`/api/template-requests/${r2.body.id}/cancel`).set(bearer(custB)).expect(200);
      expect(cancelled.body.status).toBe('CANCELLED');
    });
  });

  // ============================================= TEMPLATE REUSE & ISOLATION
  describe('One template, many independent invitation websites', () => {
    let templateId: string;
    let invA: { id: string; slug: string; event: { id: string } };
    let invB: { id: string; slug: string; event: { id: string } };

    beforeAll(async () => {
      templateId = (await seedTemplate(ctx, 'shared-template', 'wedding', { customer: { colors: true, fonts: false, sections: true } })).id;
      invA = (await approvedInvitation(ctx, custA, admin, templateId, 'Ayesha & Imran', { brideName: 'Ayesha', groomName: 'Imran' })).invitation;
      invB = (await approvedInvitation(ctx, custB, admin, templateId, 'Nila & Arjun', { brideName: 'Nila', groomName: 'Arjun' })).invitation;
    });

    it('customers customise only permitted fields; values are typed and validated', async () => {
      const r = await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA))
        .send({ values: { venue: 'Grand Palace', eventDate: inDays(60), rsvpDeadline: inDays(40), story: 'We met in a bookshop.', schedule: [{ time: '4 PM', title: 'Ceremony' }] } })
        .expect(200);
      expect(r.body.values).toMatchObject({ venue: 'Grand Palace', story: 'We met in a bookshop.' });
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ values: { notAField: 'x' } }).expect(400);
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ values: { eventDate: 'tomorrow' } }).expect(400);
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ values: { mapUrl: 'javascript:alert(1)' } }).expect(400);
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ values: { rsvpDeadline: inDays(70) } }).expect(400);
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ values: { schedule: [{ hack: 'x' }] } }).expect(400);
    });

    it('images must be uploaded to the customer\'s own event', async () => {
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ values: { coverImage: 'https://evil.example/x.png' } }).expect(400);
      const up = await ctx.http().post(`/api/events/${invA.event.id}/media`).set(bearer(custA)).attach('file', PNG, 'photo.png').expect(201);
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ values: { coverImage: up.body.url, gallery: [up.body.url] } }).expect(200);
      // B cannot use A's upload on B's invitation.
      await ctx.http().patch(`/api/invitations/${invB.id}`).set(bearer(custB)).send({ values: { coverImage: up.body.url } }).expect(400);
      // A photo in use cannot be deleted out from under the website.
      await ctx.http().delete(`/api/events/${invA.event.id}/media/${up.body.id}`).set(bearer(custA)).expect(409);
      await ctx.http().post(`/api/events/${invA.event.id}/media`).set(bearer(custA)).attach('file', Buffer.from('not an image'), 'x.png').expect(400);
    });

    it('theme and section overrides respect template permissions', async () => {
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ theme: { primary: '#112233' } }).expect(200);
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ theme: { headingFont: 'Inter' } }).expect(400);
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ theme: { decoration: 'none' } }).expect(400);
      const t = await ctx.prisma.template.findUniqueOrThrow({ where: { id: templateId }, include: { sections: true } });
      const story = t.sections.find((s) => s.type === 'STORY')!;
      const hero = t.sections.find((s) => s.type === 'HERO')!;
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ sectionOverrides: { [story.id]: { hidden: true } } }).expect(200);
      await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ sectionOverrides: { [hero.id]: { hidden: true } } }).expect(400);
      const preview = await ctx.http().get(`/api/invitations/${invA.id}/preview`).set(bearer(custA)).expect(200);
      expect(preview.body.sections.map((s: { type: string }) => s.type)).not.toContain('STORY');
      expect(preview.body.theme.primary).toBe('#112233');
    });

    it("one customer's changes never affect the other's invitation or the original template", async () => {
      const before = await ctx.prisma.template.findUniqueOrThrow({ where: { id: templateId }, include: { sections: true, fields: true } });
      const b = await ctx.http().get(`/api/invitations/${invB.id}/preview`).set(bearer(custB)).expect(200);
      expect(b.body.values.brideName).toBe('Nila');
      expect(b.body.values.story).toBeUndefined();
      expect(b.body.theme.primary).not.toBe('#112233');
      expect(b.body.sections.map((s: { type: string }) => s.type)).toContain('STORY');
      const after = await ctx.prisma.template.findUniqueOrThrow({ where: { id: templateId }, include: { sections: true, fields: true } });
      expect(after.theme).toEqual(before.theme);
      expect(after.sampleData).toEqual(before.sampleData);
      expect(after.fields.map((f) => f.defaultValue)).toEqual(before.fields.map((f) => f.defaultValue));
    });

    it('slugs are unique, validated and reserved words are refused', async () => {
      await ctx.http().patch(`/api/invitations/${invB.id}`).set(bearer(custB)).send({ slug: invA.slug }).expect(409);
      await ctx.http().patch(`/api/invitations/${invB.id}`).set(bearer(custB)).send({ slug: 'admin' }).expect(400);
      await ctx.http().patch(`/api/invitations/${invB.id}`).set(bearer(custB)).send({ slug: 'Bad Slug!' }).expect(400);
      await ctx.http().patch(`/api/invitations/${invB.id}`).set(bearer(custB)).send({ slug: 'nila-arjun-2027' }).expect(200);
      const check = await ctx.http().get(`/api/invitations/slug-check?slug=${invA.slug}`).set(bearer(custB)).expect(200);
      expect(check.body.available).toBe(false);
      invB.slug = 'nila-arjun-2027';
    });

    it('publishing requires the required fields; drafts are not public', async () => {
      await ctx.http().get(`/api/public/invites/${invA.slug}`).expect(404);
      await ctx.http().patch(`/api/invitations/${invB.id}`).set(bearer(custB)).send({ values: { venue: null } }).expect(200);
      const blocked = await ctx.http().post(`/api/invitations/${invB.id}/publish`).set(bearer(custB)).expect(400);
      expect(blocked.body.errors).toHaveProperty('eventDate');
      await ctx.http().patch(`/api/invitations/${invB.id}`).set(bearer(custB)).send({ values: { venue: 'Ocean Hall', eventDate: inDays(80) } }).expect(200);
      await ctx.http().post(`/api/invitations/${invB.id}/publish`).set(bearer(custB)).expect(200);
      await ctx.http().post(`/api/invitations/${invA.id}/publish`).set(bearer(custA)).expect(200);
    });

    it('public website is open without login and leaks no private data', async () => {
      const res = await ctx.http().get(`/api/public/invites/${invA.slug}`).expect(200);
      expect(res.body).toMatchObject({ mode: 'live', slug: invA.slug, values: { brideName: 'Ayesha', venue: 'Grand Palace' }, guest: null });
      const text = JSON.stringify(res.body);
      expect(text).not.toMatch(/a@test\.local|ownerId|passwordHash|customerId|"email":/);
      expect((await ctx.http().get(`/api/public/invites/${invB.slug}`).expect(200)).body.values.brideName).toBe('Nila');
      await ctx.http().get('/api/public/invites/does-not-exist').expect(404);
      await ctx.http().get('/api/public/invites/..%2F..%2Fetc').expect(404);
      expect((await ctx.prisma.invitation.findUniqueOrThrow({ where: { id: invA.id } })).viewCount).toBeGreaterThan(0);
    });

    // --------------------------------------------------------------- RSVP
    describe('RSVP', () => {
      let guestUrl: string;
      let guestId: string;

      it('personal links identify the guest, record opening and accept a reply within the party size', async () => {
        const g = await ctx.http().post(`/api/events/${invA.event.id}/guests`).set(bearer(custA)).send({ name: 'Dilani', email: 'dilani@x.com', partySize: 2, groupName: 'Bride side' }).expect(201);
        guestUrl = g.body.inviteUrl;
        guestId = g.body.id;
        expect(guestUrl).toContain(`/invite/${invA.slug}?g=`);
        expect(g.body.invitationStatus).toBe('NOT_SENT');
        const token = tokenOf(guestUrl);

        const view = await ctx.http().get(`/api/public/invites/${invA.slug}?g=${encodeURIComponent(token)}`).expect(200);
        expect(view.body.guest).toMatchObject({ name: 'Dilani', partySize: 2, rsvpStatus: 'PENDING' });
        expect(JSON.stringify(view.body.guest)).not.toContain('dilani@x.com');

        await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ guestToken: token, status: 'ACCEPTED', attendingCount: 3 }).expect(400);
        await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ guestToken: token, status: 'ACCEPTED' }).expect(400);
        const ok = await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ guestToken: token, status: 'ACCEPTED', attendingCount: 2, message: 'Congrats!' }).expect(200);
        expect(ok.body.guest).toMatchObject({ rsvpStatus: 'ACCEPTED', attendingCount: 2 });
        // Updating is allowed (history kept)
        await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ guestToken: token, status: 'MAYBE' }).expect(200);
        expect(await ctx.prisma.rsvpResponse.count({ where: { guestId } })).toBe(2);
        const guests = await ctx.http().get(`/api/events/${invA.event.id}/guests`).set(bearer(custA)).expect(200);
        expect(guests.body[0]).toMatchObject({ rsvpStatus: 'MAYBE', invitationStatus: 'RESPONDED' });
      });

      it('a token from another event, a tampered token or a revoked link is refused', async () => {
        const token = tokenOf(guestUrl);
        const foreign = await ctx.http().get(`/api/public/invites/${invB.slug}?g=${encodeURIComponent(token)}`).expect(200);
        expect(foreign.body).toMatchObject({ guest: null, guestLinkInvalid: true });
        await ctx.http().post(`/api/public/invites/${invB.slug}/rsvp`).send({ guestToken: token, status: 'ACCEPTED', attendingCount: 1 }).expect(404);
        const [id, sig] = token.split('.');
        // Flip the last signature character to a *different* one (a fixed 'A' would sometimes equal the real one).
        const tampered = `${id}.${sig.slice(0, -1)}${sig.endsWith('A') ? 'B' : 'A'}`;
        await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ guestToken: tampered, status: 'DECLINED' }).expect(404);
        const reset = await ctx.http().post(`/api/events/${invA.event.id}/guests/${guestId}/reset-link`).set(bearer(custA)).expect(200);
        await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ guestToken: token, status: 'DECLINED' }).expect(404);
        await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ guestToken: tokenOf(reset.body.inviteUrl), status: 'ACCEPTED', attendingCount: 1 }).expect(200);
      });

      it('open RSVP creates a guest, rejects duplicate emails, and returns a token to update', async () => {
        await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ status: 'ACCEPTED', attendingCount: 1 }).expect(400);
        const first = await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ name: 'Kasun', email: 'Kasun@X.com', status: 'ACCEPTED', attendingCount: 2 }).expect(200);
        expect(first.body.guestToken).toBeTruthy();
        const dup = await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ name: 'Imposter', email: 'kasun@x.com', status: 'DECLINED' }).expect(409);
        expect(dup.body.code).toBe('CONFLICT');
        await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ guestToken: first.body.guestToken, status: 'DECLINED' }).expect(200);
        const kasun = await ctx.prisma.guest.findFirstOrThrow({ where: { email: 'kasun@x.com' } });
        expect(kasun).toMatchObject({ rsvpStatus: 'DECLINED', source: 'OPEN_RSVP', eventId: invA.event.id });
      });

      it('host can disable open RSVP and response updates', async () => {
        await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ settings: { allowOpenRsvp: false, allowUpdates: false } }).expect(200);
        await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ name: 'Late', email: 'late@x.com', status: 'ACCEPTED', attendingCount: 1 }).expect(403);
        const g = await ctx.prisma.guest.findFirstOrThrow({ where: { email: 'kasun@x.com' } });
        const view = await ctx.http().get(`/api/events/${invA.event.id}/guests`).set(bearer(custA));
        const kasunUrl = view.body.find((x: { id: string }) => x.id === g.id).inviteUrl;
        await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ guestToken: tokenOf(kasunUrl), status: 'ACCEPTED', attendingCount: 1 }).expect(409);
        await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ settings: { bogus: true } }).expect(400);
        await ctx.http().patch(`/api/invitations/${invA.id}`).set(bearer(custA)).send({ settings: { allowOpenRsvp: true, allowUpdates: true } }).expect(200);
      });

      it('closes RSVPs after the deadline', async () => {
        await ctx.prisma.event.update({ where: { id: invA.event.id }, data: { rsvpDeadline: new Date(Date.now() - 1000) } });
        const res = await ctx.http().post(`/api/public/invites/${invA.slug}/rsvp`).send({ name: 'X', email: 'x@x.com', status: 'ACCEPTED', attendingCount: 1 }).expect(403);
        expect(res.body.message).toMatch(/closed/);
        await ctx.prisma.event.update({ where: { id: invA.event.id }, data: { rsvpDeadline: null } });
      });

      it('RSVP data stays isolated per event', async () => {
        const statsB = await ctx.http().get(`/api/events/${invB.event.id}/rsvp-stats`).set(bearer(custB)).expect(200);
        expect(statsB.body.totalGuests).toBe(0);
        expect(await ctx.prisma.rsvpResponse.count({ where: { eventId: invB.event.id } })).toBe(0);
      });

      it('unpublishing takes the public website offline', async () => {
        await ctx.http().post(`/api/invitations/${invB.id}/unpublish`).set(bearer(custB)).expect(200);
        await ctx.http().get(`/api/public/invites/${invB.slug}`).expect(404);
        await ctx.http().post(`/api/invitations/${invB.id}/publish`).set(bearer(custB)).expect(200);
      });

      it('legacy /i/<token> links resolve to the new website', async () => {
        const view = await ctx.http().get(`/api/events/${invA.event.id}/guests`).set(bearer(custA));
        const token = tokenOf(view.body[0].inviteUrl);
        const res = await ctx.http().get(`/api/public/guest-links/${encodeURIComponent(token)}`).expect(200);
        expect(res.body).toEqual({ slug: invA.slug });
      });
    });

    // ------------------------------------------------- guests & analytics
    describe('Guest management and analytics', () => {
      it('bulk import, group filter data, mark-sent scoped to the event, host-recorded replies', async () => {
        const bulk = await ctx.http().post(`/api/events/${invB.event.id}/guests/bulk`).set(bearer(custB))
          .send({ guests: [{ name: 'G1', groupName: 'Family' }, { name: 'G2', groupName: 'Friends', partySize: 3 }] }).expect(201);
        expect(bulk.body).toHaveLength(2);
        const foreignGuest = await ctx.prisma.guest.findFirstOrThrow({ where: { eventId: invA.event.id } });
        const sent = await ctx.http().post(`/api/events/${invB.event.id}/guests/mark-sent`).set(bearer(custB))
          .send({ guestIds: [bulk.body[0].id, foreignGuest.id], sent: true }).expect(200);
        expect(sent.body.updated).toBe(1);
        expect((await ctx.prisma.guest.findUniqueOrThrow({ where: { id: foreignGuest.id } })).sentAt).toBeNull();
        const upd = await ctx.http().patch(`/api/events/${invB.event.id}/guests/${bulk.body[1].id}`).set(bearer(custB)).send({ rsvpStatus: 'ACCEPTED', attendingCount: 9 }).expect(200);
        expect(upd.body.attendingCount).toBe(3);
        const responses = await ctx.http().get(`/api/events/${invB.event.id}/responses`).set(bearer(custB)).expect(200);
        expect(responses.body[0]).toMatchObject({ source: 'HOST', status: 'ACCEPTED' });
      });

      it('customer analytics use real data with groups and trend', async () => {
        const res = await ctx.http().get(`/api/customer/analytics?eventId=${invB.event.id}`).set(bearer(custB)).expect(200);
        expect(res.body.totals).toMatchObject({ totalGuests: 2, expectedAttendees: 3, invited: 2 });
        expect(res.body.groups.map((g: { group: string }) => g.group).sort()).toEqual(['Family', 'Friends']);
        expect(res.body.trend).toHaveLength(30);
        expect(res.body.trend.at(-1).ACCEPTED).toBe(1);
      });

      it('admin dashboard, guest overview (aggregates only) and analytics', async () => {
        const dash = await ctx.http().get('/api/admin/dashboard').set(bearer(admin)).expect(200);
        expect(dash.body.stats).toMatchObject({ invitations: { active: 2 }, templates: { byStatus: { PUBLISHED: expect.any(Number) } } });
        expect(dash.body.trends).toHaveLength(30);
        const guests = await ctx.http().get('/api/admin/guests').set(bearer(admin)).expect(200);
        expect(JSON.stringify(guests.body)).not.toMatch(/dilani|kasun|Bride side/i);
        expect(guests.body.items.some((e: { totalGuests: number }) => e.totalGuests > 0)).toBe(true);
        const analytics = await ctx.http().get('/api/admin/analytics').set(bearer(admin)).expect(200);
        expect(analytics.body.totals.totalGuests).toBeGreaterThan(0);
        expect(analytics.body.sources.length).toBeGreaterThan(0);
        const invitations = await ctx.http().get('/api/admin/invitations?status=PUBLISHED').set(bearer(admin)).expect(200);
        expect(invitations.body.total).toBe(2);
        await ctx.http().get('/api/admin/guests').set(bearer(custA)).expect(403);
      });

      it('admin can moderate (unpublish) an invitation; admin customer profile lists requests and invitations', async () => {
        await ctx.http().patch(`/api/admin/invitations/${invB.id}/unpublish`).set(bearer(admin)).expect(200);
        await ctx.http().get(`/api/public/invites/${invB.slug}`).expect(404);
        const b = await ctx.prisma.user.findUniqueOrThrow({ where: { email: 'b@test.local' } });
        const profile = await ctx.http().get(`/api/admin/customers/${b.id}`).set(bearer(admin)).expect(200);
        expect(profile.body.templateRequests.length).toBeGreaterThan(0);
        expect(profile.body.events[0].invitation).toMatchObject({ status: 'UNPUBLISHED' });
        expect(JSON.stringify(profile.body)).not.toMatch(/passwordHash|tokenHash/);
      });

      it('deleting an event removes its website, guests and responses', async () => {
        await ctx.http().delete(`/api/events/${invB.event.id}`).set(bearer(custB)).expect(204);
        expect(await ctx.prisma.invitation.count({ where: { id: invB.id } })).toBe(0);
        expect(await ctx.prisma.guest.count({ where: { eventId: invB.event.id } })).toBe(0);
        await ctx.http().delete(`/api/admin/templates/${templateId}`).set(bearer(admin)).expect(409);
      });
    });
  });

  // ============================================================ ADMIN MISC
  describe('Admin: customers, settings, media; profile', () => {
    it('searches customers and shows a customer profile without secrets', async () => {
      const res = await ctx.http().get('/api/admin/customers?q=customer%20a').set(bearer(admin)).expect(200);
      expect(res.body.items.map((c: { email: string }) => c.email)).toEqual(['a@test.local']);
      expect(res.body.items[0]._count).toMatchObject({ events: expect.any(Number), templateRequests: expect.any(Number) });
    });

    it('disabling a customer signs them out immediately; re-enabling restores login', async () => {
      await registerCustomer(ctx, 'c@test.local', 'Customer C');
      const { accessToken } = await login(ctx, 'c@test.local');
      const c = await ctx.prisma.user.findUniqueOrThrow({ where: { email: 'c@test.local' } });
      await ctx.http().patch(`/api/admin/customers/${c.id}/status`).set(bearer(admin)).send({ isActive: false }).expect(200);
      await ctx.http().get('/api/auth/me').set(bearer(accessToken)).expect(401);
      await ctx.http().patch(`/api/admin/customers/${c.id}/status`).set(bearer(admin)).send({ isActive: true }).expect(200);
      const adminUser = await ctx.prisma.user.findUniqueOrThrow({ where: { email: 'admin@test.local' } });
      await ctx.http().patch(`/api/admin/customers/${adminUser.id}/status`).set(bearer(admin)).send({ isActive: false }).expect(404);
    });

    it('settings: closing registration blocks sign-ups and is visible publicly', async () => {
      await ctx.http().put('/api/admin/settings').set(bearer(admin)).send({ allowRegistration: false }).expect(200);
      expect((await ctx.http().get('/api/public/settings').expect(200)).body.allowRegistration).toBe(false);
      const res = await ctx.http().post('/api/auth/register')
        .send({ name: 'Late', email: 'late@test.local', password: 'Celebrate2026', confirmPassword: 'Celebrate2026', acceptTerms: true }).expect(403);
      expect(res.body.code).toBe('REGISTRATION_CLOSED');
      await ctx.http().put('/api/admin/settings').set(bearer(admin)).send({ allowRegistration: true }).expect(200);
      await ctx.http().put('/api/admin/settings').set(bearer(custA)).send({ allowRegistration: false }).expect(403);
    });

    it('admin media library: upload template / library assets, list, delete unused', async () => {
      const t = await seedTemplate(ctx, 'media-template');
      await ctx.http().post('/api/admin/media').set(bearer(admin)).field('scope', 'TEMPLATE').attach('file', PNG, 'a.png').expect(400);
      const up = await ctx.http().post('/api/admin/media').set(bearer(admin)).field('scope', 'TEMPLATE').field('templateId', t.id).attach('file', PNG, 'hero.png').expect(201);
      const lib = await ctx.http().post('/api/admin/media').set(bearer(admin)).field('scope', 'LIBRARY').attach('file', PNG, 'lib.png').expect(201);
      const list = await ctx.http().get(`/api/admin/media?templateId=${t.id}`).set(bearer(admin)).expect(200);
      expect(list.body.items.map((m: { id: string }) => m.id)).toEqual([up.body.id]);
      await ctx.http().patch(`/api/admin/templates/${t.id}`).set(bearer(admin)).send({ thumbnailUrl: up.body.url }).expect(200);
      await ctx.http().delete(`/api/admin/media/${up.body.id}`).set(bearer(admin)).expect(409);
      await ctx.http().delete(`/api/admin/media/${lib.body.id}`).set(bearer(admin)).expect(204);
      await ctx.http().post('/api/admin/media').set(bearer(custA)).field('scope', 'LIBRARY').attach('file', PNG, 'x.png').expect(403);
    });

    it('profile: update name and change password (current password required)', async () => {
      const me = await ctx.http().patch('/api/auth/me').set(bearer(custA)).send({ name: 'Customer Alpha' }).expect(200);
      expect(me.body.user.name).toBe('Customer Alpha');
      await ctx.http().patch('/api/auth/me').set(bearer(custA)).send({ name: 'X', role: 'ADMIN' }).expect(400);
      await ctx.http().post('/api/auth/change-password').set(bearer(custA)).send({ currentPassword: 'wrong', password: 'NewPassword2027', confirmPassword: 'NewPassword2027' }).expect(400);
      const other = await login(ctx, 'a@test.local');
      await ctx.http().post('/api/auth/change-password').set(bearer(custA)).send({ currentPassword: 'Celebrate2026', password: 'NewPassword2027', confirmPassword: 'NewPassword2027' }).expect(200);
      await ctx.http().get('/api/auth/me').set(bearer(other.accessToken)).expect(401);
      await login(ctx, 'a@test.local', 'NewPassword2027');
    });
  });
});
