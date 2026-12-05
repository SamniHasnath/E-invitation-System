/**
 * Sample-data mode: a browser-only stand-in for the API, so the app can be shown on a
 * static host (e.g. Vercel) with no backend. Enabled at build time by VITE_MOCK_API
 * (see src/mock/mockMode.ts); otherwise this module is never loaded.
 *
 * - Reads come from fixtures.json, recorded from a real API with demo data only.
 * - Sign-in accepts only the demo accounts in auth/demoAccounts.ts.
 * - Edits are kept in memory for the open tab and vanish on reload.
 */
import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import raw from './fixtures.json?raw';
import { DEMO_ACCOUNTS } from '../auth/demoAccounts';

type Role = 'ADMIN' | 'CUSTOMER';
type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Fixtures {
  public: Record<string, Json>;
  customer: Record<string, Json>;
  admin: Record<string, Json>;
  users: Record<Role, Json>;
}

const db: Fixtures = JSON.parse(raw.replaceAll('__ORIGIN__', window.location.origin));
const ROLE_KEY = 'inviteaura.mockRole';
const DEMO_NOTE = 'This is a demo with sample data, so this action is turned off.';

const getRole = () => (sessionStorage.getItem(ROLE_KEY) as Role | null) ?? null;
const bucket = (role: Role | null) => (role === 'ADMIN' ? db.admin : role === 'CUSTOMER' ? db.customer : null);
const uid = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`);

class MockHttpError {
  constructor(public status: number, public body: Json) {}
}
const fail = (status: number, code: string, message: string): never => {
  throw new MockHttpError(status, { statusCode: status, code, message });
};
const demoOnly = () => fail(403, 'DEMO_MODE', DEMO_NOTE);
const notFound = () => fail(404, 'NOT_FOUND', 'Not found in the demo data.');

function requireRole(role?: Role): Role {
  const current = getRole();
  if (!current) fail(401, 'UNAUTHORIZED', 'Please sign in.');
  if (role && current !== role) fail(403, 'FORBIDDEN', 'You do not have access to this page.');
  return current!;
}

/** Search/filter/paginate an `items` list the way the admin endpoints do. */
function paged(list: Json, params: Record<string, unknown>) {
  let items: Json[] = list.items ?? [];
  const q = String(params.q ?? '').trim().toLowerCase();
  if (q) items = items.filter((x) => JSON.stringify(x).toLowerCase().includes(q));
  if (params.status) items = items.filter((x) => x.status === params.status);
  if (params.categoryId) items = items.filter((x) => (x.categoryId ?? x.category?.id ?? x.template?.category?.id) === params.categoryId);
  if (params.templateId) items = items.filter((x) => (x.templateId ?? x.template?.id) === params.templateId);
  const page = Math.max(1, Number(params.page ?? 1));
  const pageSize = Math.max(1, Number(params.pageSize ?? 10));
  return { ...list, items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize };
}

function findGet(path: string, params: Record<string, unknown>): Json {
  const key = `GET ${path}`;
  if (path === '/customer/analytics' && params.eventId) return db.customer[`GET ${path}?eventId=${params.eventId}`] ?? notFound();
  if (key in db.public) {
    const value = db.public[key];
    if (path === '/templates') {
      const q = String(params.q ?? '').trim().toLowerCase();
      return (value as Json[]).filter(
        (t) => (!params.category || t.category?.slug === params.category) && (!q || JSON.stringify([t.name, t.description, t.style]).toLowerCase().includes(q)),
      );
    }
    return value;
  }
  if (path.startsWith('/public/invites/')) return notFound();
  if (path.startsWith('/public/guest-links/')) return fail(404, 'NOT_FOUND', 'This personal link is not part of the demo.');
  if (path === '/invitations/slug-check') return { slug: params.slug, available: true };

  const isAdminPath = path.startsWith('/admin/');
  const owner = requireRole(isAdminPath ? 'ADMIN' : undefined);
  const value = bucket(owner)![key];
  if (value === undefined) return notFound();
  if (isAdminPath && value && Array.isArray(value.items)) return paged(value, params);
  return value;
}

/** Applies an edit to every recorded copy of a resource, so lists and details agree. */
function patchEverywhere(path: string, body: Json) {
  const key = `GET ${path}`;
  const role = getRole();
  const store = bucket(role);
  if (!store || !(key in store)) return notFound();
  const merged = deepMerge(store[key], body);
  store[key] = merged;
  return merged;
}

function deepMerge(target: Json, patch: Json): Json {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return patch;
  const out = { ...(target ?? {}) };
  for (const [k, v] of Object.entries(patch)) out[k] = v && typeof v === 'object' && !Array.isArray(v) ? deepMerge(out[k], v) : v;
  return out;
}

function guestsKey(eventId: string) {
  return `GET /events/${eventId}/guests`;
}

function newGuest(eventId: string, input: Json) {
  return {
    id: uid(), eventId, name: input.name, email: input.email ?? null, phone: input.phone ?? null, companyName: input.companyName ?? null, jobTitle: input.jobTitle ?? null,
    groupName: input.groupName ?? null, partySize: input.partySize ?? 1, notes: input.notes ?? null, tableNumber: input.tableNumber ?? null,
    rsvpStatus: 'PENDING', attendingCount: null, dietary: null, rsvpMessage: null, respondedAt: null, invitationStatus: 'NOT_SENT', sentAt: null,
    inviteUrl: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
}

function handleWrite(method: string, path: string, body: Json): Json {
  // ---- auth
  if (path === '/auth/login') {
    const account = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === String(body?.email ?? '').trim().toLowerCase() && a.password === body?.password);
    if (!account) return fail(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    sessionStorage.setItem(ROLE_KEY, account.role);
    return { accessToken: `mock.${account.role}`, user: db.users[account.role] };
  }
  if (path === '/auth/refresh') {
    const role = getRole();
    return role ? { accessToken: `mock.${role}` } : fail(401, 'UNAUTHORIZED', 'No session');
  }
  if (path === '/auth/logout' || path === '/auth/logout-all') {
    sessionStorage.removeItem(ROLE_KEY);
    return { message: 'Signed out' };
  }
  if (path === '/auth/me' && method === 'PATCH') {
    const role = requireRole();
    db.users[role] = { ...db.users[role], name: body.name };
    bucket(role)!['GET /auth/me'] = { user: db.users[role] };
    return { user: db.users[role] };
  }
  if (path === '/auth/register') return fail(403, 'DEMO_MODE', 'Registration is turned off in this demo. Use a demo account on the sign-in page.');
  if (path.startsWith('/auth/')) return demoOnly();

  // ---- public RSVP: answer in memory, show the guest their reply
  const rsvp = path.match(/^\/public\/invites\/([^/]+)\/rsvp$/);
  if (rsvp) {
    const key = `GET /public/invites/${decodeURIComponent(rsvp[1])}`;
    const site = db.public[key] ?? notFound();
    const guest = {
      ...(site.guest ?? { partySize: Number(body.attendingCount ?? 1) || 1 }),
      name: body.name ?? site.guest?.name ?? 'Guest', phone: body.phone ?? null, rsvpStatus: body.status,
      attendingCount: body.status === 'ACCEPTED' ? Number(body.attendingCount ?? 1) : 0, dietary: body.dietary ?? null,
      rsvpMessage: body.message ?? null, respondedAt: new Date().toISOString(),
    };
    return (db.public[key] = { ...site, guest, guestToken: site.guestToken ?? `demo-${uid()}` });
  }

  requireRole();

  // ---- guests
  const g = path.match(/^\/events\/([^/]+)\/guests(?:\/(bulk|mark-sent|[^/]+))?(?:\/(reset-link))?$/);
  if (g) {
    const [, eventId, sub, action] = g;
    const store = bucket(getRole())!;
    const list: Json[] = store[guestsKey(eventId)] ?? [];
    if (!sub && method === 'POST') { const row = newGuest(eventId, body); store[guestsKey(eventId)] = [...list, row]; return row; }
    if (sub === 'bulk') { const rows = (body.guests ?? []).map((x: Json) => newGuest(eventId, x)); store[guestsKey(eventId)] = [...list, ...rows]; return rows; }
    if (sub === 'mark-sent') {
      store[guestsKey(eventId)] = list.map((x) => (body.guestIds?.includes(x.id) ? { ...x, invitationStatus: body.sent ? 'SENT' : 'NOT_SENT', sentAt: body.sent ? new Date().toISOString() : null } : x));
      return { updated: body.guestIds?.length ?? 0 };
    }
    const row = list.find((x) => x.id === sub) ?? notFound();
    if (action === 'reset-link') return row;
    if (method === 'DELETE') { store[guestsKey(eventId)] = list.filter((x) => x.id !== sub); return {}; }
    const updated = { ...row, ...body, updatedAt: new Date().toISOString() };
    store[guestsKey(eventId)] = list.map((x) => (x.id === sub ? updated : x));
    return updated;
  }

  // ---- things that need a real server
  if (/\/media$/.test(path) && method === 'POST') return fail(403, 'DEMO_MODE', 'Image uploads are turned off in this demo.');
  if (/\/pay$/.test(path)) return fail(403, 'DEMO_MODE', 'Checkout is turned off in this demo.');
  if (path === '/invitations' || path === '/template-requests' || /\/duplicate$/.test(path) || (method === 'POST' && /^\/admin\/(templates|categories)$/.test(path))) {
    return fail(403, 'DEMO_MODE', 'Creating new items is turned off in this demo. Open one of the sample items to explore the editor.');
  }
  if (method === 'DELETE') return demoOnly();

  // ---- publish state
  const pub = path.match(/^\/invitations\/([^/]+)\/(publish|unpublish)$/);
  if (pub) return patchEverywhere(`/invitations/${pub[1]}`, { status: pub[2] === 'publish' ? 'PUBLISHED' : 'DRAFT' });

  // ---- generic edit of a recorded resource (invitation, event, template, category, settings)
  const target = path.replace(/\/(status|structure)$/, '');
  if (method === 'PATCH' || method === 'PUT') {
    const store = bucket(getRole())!;
    if (`GET ${target}` in store) return patchEverywhere(target, body);
    const listKey = `GET ${target.replace(/\/[^/]+$/, '')}`;
    const list = store[listKey];
    const id = target.split('/').pop();
    if (Array.isArray(list)) {
      store[listKey] = list.map((x: Json) => (x.id === id ? { ...x, ...body } : x));
      return store[listKey].find((x: Json) => x.id === id) ?? notFound();
    }
  }
  return demoOnly();
}

function respond(config: InternalAxiosRequestConfig, status: number, data: Json): AxiosResponse {
  return { data, status, statusText: String(status), headers: new AxiosHeaders(), config, request: {} };
}

/** Axios adapter: answers every request from the sample data. */
export const mockAdapter: AxiosAdapter = async (config) => {
  await new Promise((r) => setTimeout(r, 120 + Math.random() * 180));
  const method = (config.method ?? 'get').toUpperCase();
  const path = (config.url ?? '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/api/, '').split('?')[0];
  const params = (config.params ?? {}) as Record<string, unknown>;
  const body = typeof config.data === 'string' && config.data ? JSON.parse(config.data) : config.data;
  try {
    const data = method === 'GET' ? findGet(path, params) : handleWrite(method, path, body);
    return respond(config, 200, structuredClone(data));
  } catch (err) {
    if (!(err instanceof MockHttpError)) throw err;
    const response = respond(config, err.status, err.body);
    throw new AxiosError(err.body.message, err.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST, config, {}, response);
  }
};
