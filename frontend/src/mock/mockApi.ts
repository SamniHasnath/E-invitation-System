/**
 * Sample-data & Vercel-only mode: a browser-only stand-in for the API, so the app
 * works end-to-end on a static host (e.g. Vercel) with no backend.
 * Enabled at build time by VITE_MOCK_API=true (see src/mock/mockMode.ts).
 *
 * - Reads come from fixtures.json + localStorage persistence.
 * - Customers can create new invitations from templates, upload & auto-anime photos,
 *   complete the mockup checkout, and share a working Vercel URL (?d=...).
 */
import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import raw from './fixtures.json?raw';
import { DEMO_ACCOUNTS } from '../auth/demoAccounts';
import { createEternalVowsTemplate, ETERNAL_VOWS_ID } from './eternalVowsFixture';

type Role = 'ADMIN' | 'CUSTOMER';
type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Fixtures {
  public: Record<string, Json>;
  customer: Record<string, Json>;
  admin: Record<string, Json>;
  users: Record<Role, Json>;
}

const DB_STORAGE_KEY = 'inviteaura.mockDb.v1';
const ROLE_KEY = 'inviteaura.mockRole';
const DEMO_NOTE = 'This is a demo with sample data, so this action is turned off.';

function loadDb(): Fixtures {
  const base: Fixtures = JSON.parse(raw.replaceAll('__ORIGIN__', window.location.origin));
  try {
    const saved = localStorage.getItem(DB_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<Fixtures>;
      if (parsed.public && parsed.customer && parsed.admin && parsed.users) {
        return parsed as Fixtures;
      }
    }
  } catch {
    /* ignore storage read errors */
  }
  return base;
}

function ensureEternalVows(target: Fixtures) {
  const list: Json[] = target.public['GET /templates'] ?? [];
  if (list.some((t) => t.id === ETERNAL_VOWS_ID || t.slug === 'eternal-vows')) return;
  const weddingCat = list.find((t) => t.category?.slug === 'wedding')?.category ?? {
    id: 'cat-wedding',
    slug: 'wedding',
    name: 'Wedding',
  };
  const ev = createEternalVowsTemplate(weddingCat);
  target.public['GET /templates'] = [ev.summary, ...list];
  target.public[`GET /templates/${ETERNAL_VOWS_ID}`] = ev.detail;
}

const db: Fixtures = loadDb();
ensureEternalVows(db);

function saveDb() {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* quota exceeded — keep working in memory for current session */
  }
}

const getRole = () => (sessionStorage.getItem(ROLE_KEY) as Role | null) ?? null;
const bucket = (role: Role | null) => (role === 'ADMIN' ? db.admin : role === 'CUSTOMER' ? db.customer : null);
const uid = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`);

function encodeSharePayload(payload: Json): string {
  // Keep text, theme, sections, rsvp, and non-huge URLs so the link stays shareable
  const compactValues: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload.values ?? {})) {
    if (typeof v === 'string' && v.startsWith('data:') && v.length > 24_000) continue;
    if (Array.isArray(v)) {
      compactValues[k] = v.filter((x) => !(typeof x === 'string' && x.startsWith('data:') && x.length > 24_000));
    } else {
      compactValues[k] = v;
    }
  }
  const slim = {
    mode: 'live',
    slug: payload.slug,
    template: payload.template,
    theme: payload.theme,
    sections: payload.sections,
    fields: payload.fields,
    values: compactValues,
    rsvp: payload.rsvp,
    guest: null,
    guestToken: null,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(slim));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeSharePayload(encoded: string): Json | null {
  try {
    const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const bin = atob(pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function buildLiveUrl(slug: string, payload?: Json): string {
  const base = `${window.location.origin}/invite/${slug}`;
  if (!payload) return base;
  try {
    const encoded = encodeSharePayload(payload);
    if (encoded.length < 16_000) return `${base}?d=${encoded}`;
  } catch {
    /* fallback to slug-only URL */
  }
  return base;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      // Compress large images slightly so they fit comfortably in localStorage & shareable URLs
      const img = new Image();
      img.onload = () => {
        const max = 640;
        const scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(result); return; }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.onerror = () => reject(new Error('Failed to read uploaded image.'));
    reader.readAsDataURL(file);
  });
}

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

  // Check URL-encoded shareable payload (?d=...) on public invite links first
  if (path.startsWith('/public/invites/')) {
    const urlParams = new URLSearchParams(window.location.search);
    const shared = urlParams.get('d');
    if (shared) {
      const decoded = decodeSharePayload(shared);
      if (decoded) return decoded;
    }
  }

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
  if (path === '/invitations/slug-check') {
    const s = String(params.slug ?? '').trim().toLowerCase();
    const taken = `GET /public/invites/${s}` in db.public;
    return { slug: s, available: !taken };
  }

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

function syncPublicSite(inv: Json) {
  const previewKey = `GET /invitations/${inv.id}/preview`;
  const existingPreview = db.customer[previewKey] ?? {};
  const resolvedTheme = { ...(inv.template?.theme ?? {}), ...(inv.theme ?? {}) };
  const hiddenIds = new Set(
    Object.entries(inv.sectionOverrides ?? {})
      .filter(([, v]) => (v as { hidden?: boolean })?.hidden)
      .map(([k]) => k),
  );
  const sections = (inv.template?.sections ?? existingPreview.sections ?? []).filter((s: Json) => !hiddenIds.has(s.id));
  const payload = {
    mode: inv.status === 'PUBLISHED' ? 'live' : 'preview',
    slug: inv.slug,
    template: {
      id: inv.template?.id,
      name: inv.template?.name,
      style: inv.template?.style ?? null,
      category: inv.template?.category ?? null,
    },
    theme: resolvedTheme,
    sections,
    fields: (inv.template?.fields ?? existingPreview.fields ?? []).map((f: Json) => ({ key: f.key, label: f.label, type: f.type })),
    values: inv.values ?? {},
    rsvp: {
      allowOpenRsvp: inv.settings?.allowOpenRsvp ?? true,
      collectAttendingCount: inv.settings?.collectAttendingCount ?? true,
      collectDietary: inv.settings?.collectDietary ?? true,
      collectMessage: inv.settings?.collectMessage ?? true,
      allowUpdates: inv.settings?.allowUpdates ?? true,
      maxPartySize: inv.settings?.maxPartySize ?? 8,
      open: true,
      reason: null,
      deadline: inv.values?.rsvpDeadline ?? null,
    },
    guest: null,
    guestToken: null,
  };
  db.customer[previewKey] = payload;
  if (inv.status === 'PUBLISHED') {
    db.public[`GET /public/invites/${inv.slug}`] = { ...payload, mode: 'live' };
    inv.url = buildLiveUrl(inv.slug, payload);
  } else {
    inv.url = `${window.location.origin}/invite/${inv.slug}`;
  }
  return payload;
}

async function handleWrite(method: string, path: string, body: Json): Promise<Json> {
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
    saveDb();
    return { user: db.users[role] };
  }
  if (path === '/auth/register') return fail(403, 'DEMO_MODE', 'Registration is turned off in this demo. Use a demo account on the sign-in page.');
  if (path.startsWith('/auth/')) return demoOnly();

  // ---- public RSVP: answer in memory + localStorage, show the guest their reply
  const rsvp = path.match(/^\/public\/invites\/([^/]+)\/rsvp$/);
  if (rsvp) {
    const key = `GET /public/invites/${decodeURIComponent(rsvp[1])}`;
    let site = db.public[key];
    if (!site) {
      const shared = new URLSearchParams(window.location.search).get('d');
      if (shared) site = decodeSharePayload(shared);
    }
    if (!site) notFound();
    const guest = {
      ...(site.guest ?? { partySize: Number(body.attendingCount ?? 1) || 1 }),
      name: body.name ?? site.guest?.name ?? 'Guest', phone: body.phone ?? null, rsvpStatus: body.status,
      attendingCount: body.status === 'ACCEPTED' ? Number(body.attendingCount ?? 1) : 0, dietary: body.dietary ?? null,
      rsvpMessage: body.message ?? null, respondedAt: new Date().toISOString(),
    };
    db.public[key] = { ...site, guest, guestToken: site.guestToken ?? `demo-${uid()}` };
    saveDb();
    return db.public[key];
  }

  requireRole();

  // ---- create invitation from template (Vercel-only full flow)
  if (path === '/invitations' && method === 'POST') {
    const templateId = body?.templateId;
    const tmpl = db.public[`GET /templates/${templateId}`];
    if (!tmpl) return fail(404, 'NOT_FOUND', 'Template not found.');
    const now = new Date().toISOString();
    const invId = uid();
    const eventId = uid();
    const slug = `${tmpl.slug || 'invite'}-${invId.slice(0, 6)}`;
    const sample = structuredClone(tmpl.preview?.values ?? {});
    const eventTitle = String(sample.title || `${tmpl.name} Celebration`);

    const eventObj = {
      id: eventId,
      title: eventTitle,
      hostNames: sample.hostNames ?? 'Aanya & Rohan',
      eventDate: sample.eventDate ?? now,
      venue: sample.venue ?? 'Grand Conservatory',
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    const detail = {
      id: invId,
      slug,
      status: 'DRAFT',
      publishedAt: null,
      viewCount: 0,
      updatedAt: now,
      url: `${window.location.origin}/invite/${slug}`,
      theme: {},
      sectionOverrides: {},
      settings: {
        allowOpenRsvp: true,
        collectAttendingCount: true,
        collectDietary: true,
        collectMessage: true,
        allowUpdates: true,
        maxPartySize: 8,
      },
      event: eventObj,
      values: sample,
      template: {
        id: tmpl.id,
        name: tmpl.name,
        style: tmpl.style,
        theme: tmpl.theme,
        category: tmpl.category,
        customization: tmpl.customization ?? { colors: true, fonts: false, sections: true },
        sections: tmpl.sections ?? tmpl.preview?.sections ?? [],
        fields: tmpl.fields ?? [],
      },
      payment: {
        price: tmpl.price ?? 1499,
        currency: tmpl.currency ?? 'LKR',
        paid: false,
      },
      missingRequired: [],
    };

    const listEntry = {
      id: invId,
      slug,
      status: 'DRAFT',
      publishedAt: null,
      viewCount: 0,
      updatedAt: now,
      theme: {},
      url: detail.url,
      event: eventObj,
      template: { id: tmpl.id, name: tmpl.name, style: tmpl.style, theme: tmpl.theme, category: tmpl.category },
      responses: { total: 0, accepted: 0, declined: 0, maybe: 0 },
      paid: false,
      price: detail.payment.price,
    };

    db.customer[`GET /invitations/${invId}`] = detail;
    db.customer[`GET /events/${eventId}`] = eventObj;
    db.customer[`GET /events/${eventId}/media`] = [];
    db.customer[`GET /events/${eventId}/guests`] = [];
    db.customer['GET /invitations'] = [listEntry, ...(db.customer['GET /invitations'] ?? [])];
    db.customer['GET /events'] = [eventObj, ...(db.customer['GET /events'] ?? [])];
    syncPublicSite(detail);
    saveDb();
    return detail;
  }

  // ---- upload image / auto-anime portrait to event media
  const mediaMatch = path.match(/^\/events\/([^/]+)\/media$/);
  if (mediaMatch && method === 'POST') {
    const eventId = mediaMatch[1];
    const file = body instanceof FormData ? body.get('file') : null;
    if (!(file instanceof File)) return fail(400, 'VALIDATION_FAILED', 'Please choose an image to upload.');
    const dataUrl = await fileToDataUrl(file);
    const item = {
      id: uid(),
      scope: 'EVENT',
      url: dataUrl,
      mimeType: 'image/jpeg',
      sizeBytes: dataUrl.length,
      originalName: file.name,
      createdAt: new Date().toISOString(),
      eventId,
    };
    const key = `GET /events/${eventId}/media`;
    db.customer[key] = [item, ...(db.customer[key] ?? [])];
    saveDb();
    return item;
  }

  // ---- mockup checkout & publish
  const payMatch = path.match(/^\/invitations\/([^/]+)\/pay$/);
  if (payMatch && method === 'POST') {
    const invId = payMatch[1];
    const invKey = `GET /invitations/${invId}`;
    const detail = db.customer[invKey];
    if (!detail) return notFound();
    const cardDigits = String(body?.cardNumber ?? '').replace(/\D/g, '');
    if (cardDigits.endsWith('0002')) {
      return fail(402, 'PAYMENT_DECLINED', 'Your card was declined (demo test card).');
    }
    const now = new Date().toISOString();
    detail.payment = {
      ...detail.payment,
      paid: true,
      paidAt: now,
      receipt: {
        reference: `IA-${now.slice(0, 10).replace(/-/g, '')}-${invId.slice(0, 6).toUpperCase()}`,
        amount: detail.payment?.price ?? 1499,
        currency: detail.payment?.currency ?? 'LKR',
        cardLast4: cardDigits.slice(-4) || '4242',
        method: 'DEMO_CARD',
        createdAt: now,
      },
    };
    detail.status = 'PUBLISHED';
    detail.publishedAt = now;
    detail.updatedAt = now;
    syncPublicSite(detail);
    db.customer['GET /invitations'] = (db.customer['GET /invitations'] ?? []).map((x: Json) =>
      x.id === invId ? { ...x, status: 'PUBLISHED', publishedAt: now, paid: true, url: detail.url } : x,
    );
    saveDb();
    return detail;
  }

  // ---- guests
  const g = path.match(/^\/events\/([^/]+)\/guests(?:\/(bulk|mark-sent|[^/]+))?(?:\/(reset-link))?$/);
  if (g) {
    const [, eventId, sub, action] = g;
    const store = bucket(getRole())!;
    const list: Json[] = store[guestsKey(eventId)] ?? [];
    if (!sub && method === 'POST') { const row = newGuest(eventId, body); store[guestsKey(eventId)] = [...list, row]; saveDb(); return row; }
    if (sub === 'bulk') { const rows = (body.guests ?? []).map((x: Json) => newGuest(eventId, x)); store[guestsKey(eventId)] = [...list, ...rows]; saveDb(); return rows; }
    if (sub === 'mark-sent') {
      store[guestsKey(eventId)] = list.map((x) => (body.guestIds?.includes(x.id) ? { ...x, invitationStatus: body.sent ? 'SENT' : 'NOT_SENT', sentAt: body.sent ? new Date().toISOString() : null } : x));
      saveDb();
      return { updated: body.guestIds?.length ?? 0 };
    }
    const row = list.find((x) => x.id === sub) ?? notFound();
    if (action === 'reset-link') return row;
    if (method === 'DELETE') { store[guestsKey(eventId)] = list.filter((x) => x.id !== sub); saveDb(); return {}; }
    const updated = { ...row, ...body, updatedAt: new Date().toISOString() };
    store[guestsKey(eventId)] = list.map((x) => (x.id === sub ? updated : x));
    saveDb();
    return updated;
  }

  if (path === '/template-requests' || /\/duplicate$/.test(path) || (method === 'POST' && /^\/admin\/(templates|categories)$/.test(path))) {
    return fail(403, 'DEMO_MODE', 'Creating new admin items is turned off in this demo.');
  }
  if (method === 'DELETE') return demoOnly();

  // ---- publish state
  const pub = path.match(/^\/invitations\/([^/]+)\/(publish|unpublish)$/);
  if (pub) {
    const detail = patchEverywhere(`/invitations/${pub[1]}`, { status: pub[2] === 'publish' ? 'PUBLISHED' : 'DRAFT' });
    syncPublicSite(detail);
    db.customer['GET /invitations'] = (db.customer['GET /invitations'] ?? []).map((x: Json) =>
      x.id === pub[1] ? { ...x, status: detail.status, url: detail.url } : x,
    );
    saveDb();
    return detail;
  }

  // ---- generic edit of a recorded resource (invitation, event, template, category, settings)
  const target = path.replace(/\/(status|structure)$/, '');
  if (method === 'PATCH' || method === 'PUT') {
    const store = bucket(getRole())!;
    if (`GET ${target}` in store) {
      const updated = patchEverywhere(target, body);
      if (target.startsWith('/invitations/')) {
        syncPublicSite(updated);
        const invId = target.split('/').pop();
        db.customer['GET /invitations'] = (db.customer['GET /invitations'] ?? []).map((x: Json) =>
          x.id === invId ? { ...x, slug: updated.slug, theme: updated.theme, url: updated.url, updatedAt: new Date().toISOString() } : x,
        );
      }
      saveDb();
      return updated;
    }
    const listKey = `GET ${target.replace(/\/[^/]+$/, '')}`;
    const list = store[listKey];
    const id = target.split('/').pop();
    if (Array.isArray(list)) {
      store[listKey] = list.map((x: Json) => (x.id === id ? { ...x, ...body } : x));
      saveDb();
      return store[listKey].find((x: Json) => x.id === id) ?? notFound();
    }
  }
  return demoOnly();
}

function respond(config: InternalAxiosRequestConfig, status: number, data: Json): AxiosResponse {
  return { data, status, statusText: String(status), headers: new AxiosHeaders(), config, request: {} };
}

/** Axios adapter: answers every request in Vercel-only mode. */
export const mockAdapter: AxiosAdapter = async (config) => {
  await new Promise((r) => setTimeout(r, 90 + Math.random() * 140));
  const method = (config.method ?? 'get').toUpperCase();
  const path = (config.url ?? '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/api/, '').split('?')[0];
  const params = (config.params ?? {}) as Record<string, unknown>;
  const body = typeof config.data === 'string' && config.data ? JSON.parse(config.data) : config.data;
  try {
    const data = method === 'GET' ? findGet(path, params) : await handleWrite(method, path, body);
    return respond(config, 200, structuredClone(data));
  } catch (err) {
    if (!(err instanceof MockHttpError)) throw err;
    const response = respond(config, err.status, err.body);
    throw new AxiosError(err.body.message, err.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST, config, {}, response);
  }
};
