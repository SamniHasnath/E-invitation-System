import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { api } from '../services/api/client';
import { adminApi, customerApi, publicApi } from '../services/api/domain';
import { toApiError } from '../services/api/errors';
import { authService } from '../auth/services/authService';
import { DEMO_ACCOUNTS } from '../auth/demoAccounts';
import { mockAdapter } from './mockApi';

const account = (role: 'ADMIN' | 'CUSTOMER') => DEMO_ACCOUNTS.find((a) => a.role === role)!;
const errorOf = (p: Promise<unknown>) => p.then(() => null, (e) => toApiError(e));

describe('sample-data API', () => {
  beforeAll(() => {
    api.defaults.adapter = mockAdapter;
  });
  beforeEach(() => sessionStorage.clear());

  it('serves the public catalogue and every template preview without signing in', async () => {
    const templates = await customerApi.templates();
    expect(templates.length).toBeGreaterThan(0);
    for (const t of templates) expect((await customerApi.template(t.id)).id).toBe(t.id);
    const weddings = await customerApi.templates({ category: 'wedding' });
    expect(weddings.every((t) => t.category?.slug === 'wedding')).toBe(true);
  });

  it('serves the sample invitation websites', async () => {
    const site = await publicApi.invite('amaya-and-nimal');
    expect(site.sections.length).toBeGreaterThan(0);
    expect((await errorOf(publicApi.invite('no-such-site')))?.status).toBe(404);
  });

  it('accepts only the demo accounts', async () => {
    expect((await errorOf(authService.login('someone@example.com', 'Wrong123')))?.code).toBe('INVALID_CREDENTIALS');
    const user = await authService.login(account('CUSTOMER').email, account('CUSTOMER').password);
    expect(user.role).toBe('CUSTOMER');
    expect((await authService.restoreSession())?.email).toBe(account('CUSTOMER').email);
  });

  it('gives the customer their dashboard but not admin pages', async () => {
    await authService.login(account('CUSTOMER').email, account('CUSTOMER').password);
    expect((await customerApi.dashboard()).stats.invitations).toBeGreaterThan(0);
    const [event] = await customerApi.events();
    const before = await customerApi.guests(event.id);
    await customerApi.addGuest(event.id, { name: 'New Guest', partySize: 1 });
    expect(await customerApi.guests(event.id)).toHaveLength(before.length + 1);
    expect((await errorOf(adminApi.dashboard()))?.status).toBe(403);
  });

  it('gives the admin paged, searchable lists', async () => {
    await authService.login(account('ADMIN').email, account('ADMIN').password);
    const page = await adminApi.templates({ page: 1, pageSize: 5 });
    expect(page.items).toHaveLength(5);
    expect(page.total).toBeGreaterThan(5);
    const customers = await adminApi.customers({ q: 'demo' });
    expect(customers.items.every((c) => /demo/i.test(c.name + c.email))).toBe(true);
    await authService.logout();
    expect((await errorOf(adminApi.dashboard()))?.status).toBe(401);
  });
});
