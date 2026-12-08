import { api } from './client';
import type { RsvpInput, SitePayload, SiteTheme } from '../../site/types';
import type {
  Activity, AdminTemplate, CatalogTemplate, CatalogTemplateDetail, Category, CustomerAnalytics, EventItem, EventStatus, Guest, InvitationDetail,
  InvitationListItem, InvitationSettings, InvitationStatus, MediaItem, MediaScope, Paged, PlatformSettings, RequestDetails, RequestStatus, RsvpResponse,
  RsvpStatus, RsvpSummary, TemplateField, TemplateRequest, TemplateSection, TemplateStatus, TrendPoint,
} from '../../types/domain';

const data = <T,>(p: Promise<{ data: T }>) => p.then((r) => r.data);
const upload = (file: File, extra: Record<string, string> = {}) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(extra)) form.append(k, v);
  form.append('file', file);
  return form;
};

export type RequestInput = Partial<{
  templateId: string; eventTitle: string; eventDate: string | null; venue: string | null; venueAddress: string | null; guestEstimate: number | null;
  contactName: string | null; contactEmail: string | null; contactPhone: string | null; message: string | null; specialRequirements: string | null;
  photoPreferences: string | null; details: RequestDetails;
}>;
export type EventInput = Partial<Pick<EventItem, 'title' | 'hostNames' | 'message' | 'eventDate' | 'endDate' | 'venue' | 'venueAddress' | 'mapUrl' | 'dressCode' | 'rsvpDeadline' | 'status'>>;
export type GuestInput = Partial<Pick<Guest, 'name' | 'email' | 'phone' | 'companyName' | 'jobTitle' | 'groupName' | 'partySize' | 'notes' | 'tableNumber' | 'rsvpStatus' | 'attendingCount' | 'dietary'>>;
export type InvitationInput = Partial<{
  values: Record<string, unknown>; theme: Partial<SiteTheme>; sectionOverrides: Record<string, { hidden: boolean }>; settings: Partial<InvitationSettings>; slug: string;
}>;

export interface CustomerDashboard {
  stats: {
    events: number; invitations: number; publishedInvitations: number; pendingRequests: number; needsInformation: number; approvedRequests: number; readyToCreate: number;
    guests: number; accepted: number; declined: number; maybe: number; pending: number; expectedAttendees: number; responseRate: number; views: number;
  };
  upcomingEvents: { id: string; title: string; eventType: string | null; eventDate: string | null; venue: string | null; status: EventStatus; guestCount: number; invitation: { id: string; slug: string; status: InvitationStatus } | null }[];
}

/** Customer-facing API (all scoped to the signed-in user by the server). */
export const customerApi = {
  dashboard: () => data(api.get<CustomerDashboard>('/customer/dashboard')),
  analytics: (eventId?: string) => data(api.get<CustomerAnalytics>('/customer/analytics', { params: eventId ? { eventId } : {} })),

  categories: () => data(api.get<Category[]>('/categories')),
  templates: (params: { category?: string; q?: string } = {}) => data(api.get<CatalogTemplate[]>('/templates', { params })),
  template: (id: string) => data(api.get<CatalogTemplateDetail>(`/templates/${id}`)),

  requests: () => data(api.get<TemplateRequest[]>('/template-requests')),
  request: (id: string) => data(api.get<TemplateRequest>(`/template-requests/${id}`)),
  createRequest: (body: RequestInput) => data(api.post<TemplateRequest>('/template-requests', body)),
  updateRequest: (id: string, body: RequestInput) => data(api.patch<TemplateRequest>(`/template-requests/${id}`, body)),
  messageRequest: (id: string, message: string) => data(api.post<TemplateRequest>(`/template-requests/${id}/messages`, { message })),
  cancelRequest: (id: string) => data(api.post<TemplateRequest>(`/template-requests/${id}/cancel`)),

  events: () => data(api.get<EventItem[]>('/events')),
  event: (id: string) => data(api.get<EventItem>(`/events/${id}`)),
  updateEvent: (id: string, body: EventInput) => data(api.patch<EventItem>(`/events/${id}`, body)),
  deleteEvent: (id: string) => api.delete(`/events/${id}`),

  invitations: () => data(api.get<InvitationListItem[]>('/invitations')),
  invitation: (id: string) => data(api.get<InvitationDetail>(`/invitations/${id}`)),
  /** "Customize design": start your own website copy of a published template. */
  createInvitationFromTemplate: (templateId: string) => data(api.post<InvitationDetail>('/invitations', { templateId })),
  /** DEMO checkout: pays the template price and publishes. No real money moves. */
  payInvitation: (id: string, card: { cardName: string; cardNumber: string; expiry: string; cvc: string }) => data(api.post<InvitationDetail>(`/invitations/${id}/pay`, card)),
  /** Legacy: websites from requests approved before the request step was removed. */
  createInvitation: (requestId: string) => data(api.post<InvitationDetail>('/invitations', { requestId })),
  updateInvitation: (id: string, body: InvitationInput) => data(api.patch<InvitationDetail>(`/invitations/${id}`, body)),
  previewInvitation: (id: string) => data(api.get<SitePayload>(`/invitations/${id}/preview`)),
  publishInvitation: (id: string) => data(api.post<InvitationDetail>(`/invitations/${id}/publish`)),
  unpublishInvitation: (id: string) => data(api.post<InvitationDetail>(`/invitations/${id}/unpublish`)),
  checkSlug: (slug: string, invitationId?: string) => data(api.get<{ slug: string; available: boolean; reason?: string }>('/invitations/slug-check', { params: { slug, invitationId } })),

  media: (eventId: string) => data(api.get<MediaItem[]>(`/events/${eventId}/media`)),
  uploadMedia: (eventId: string, file: File) => data(api.post<MediaItem>(`/events/${eventId}/media`, upload(file))),
  deleteMedia: (eventId: string, mediaId: string) => api.delete(`/events/${eventId}/media/${mediaId}`),

  guests: (eventId: string) => data(api.get<Guest[]>(`/events/${eventId}/guests`)),
  addGuest: (eventId: string, body: GuestInput) => data(api.post<Guest>(`/events/${eventId}/guests`, body)),
  addGuests: (eventId: string, guests: GuestInput[]) => data(api.post<Guest[]>(`/events/${eventId}/guests/bulk`, { guests })),
  updateGuest: (eventId: string, guestId: string, body: GuestInput) => data(api.patch<Guest>(`/events/${eventId}/guests/${guestId}`, body)),
  deleteGuest: (eventId: string, guestId: string) => api.delete(`/events/${eventId}/guests/${guestId}`),
  resetLink: (eventId: string, guestId: string) => data(api.post<Guest>(`/events/${eventId}/guests/${guestId}/reset-link`)),
  markSent: (eventId: string, guestIds: string[], sent: boolean) => data(api.post<{ updated: number }>(`/events/${eventId}/guests/mark-sent`, { guestIds, sent })),
  stats: (eventId: string) => data(api.get<RsvpSummary & { eventId: string }>(`/events/${eventId}/rsvp-stats`)),
  responses: (eventId: string) => data(api.get<RsvpResponse[]>(`/events/${eventId}/responses`)),
};

// ======================================================================= admin

export interface AdminCustomer {
  id: string; name: string; email: string; role: 'CUSTOMER'; isActive: boolean; emailVerified: boolean;
  createdAt: string; lastLoginAt: string | null; _count?: { events: number; templateRequests: number };
}
export interface AdminCustomerDetail extends AdminCustomer {
  activeSessions: number;
  events: { id: string; title: string; status: EventStatus; eventDate: string | null; eventType: string | null; _count: { guests: number }; invitation: { id: string; slug: string; status: InvitationStatus; viewCount: number; template: { name: string } } | null }[];
  templateRequests: { id: string; eventTitle: string; status: RequestStatus; createdAt: string; reviewedAt: string | null; template: { name: string } }[];
}
export interface AdminStats {
  customers: number; activeCustomers: number; newCustomers30d: number;
  revenue: { currency: string; total: number; last30d: number; payments: number };
  templates: { total: number; byStatus: Record<TemplateStatus, number> };
  requests: { total: number; byStatus: Record<RequestStatus, number>; pendingApprovals: number };
  invitations: { total: number; byStatus: Record<InvitationStatus, number>; active: number };
  events: { total: number; byStatus: Record<EventStatus, number>; upcoming30d: number };
  rsvp: { totalGuests: number; byStatus: Record<RsvpStatus, number>; responded: number; responseRate: number; expectedAttendees: number; submissions: number };
}
export interface AdminDashboard {
  admin: { name: string; email: string };
  stats: AdminStats;
  pendingRequests: { id: string; eventTitle: string; status: RequestStatus; createdAt: string; eventDate: string | null; customer: { name: string }; template: { name: string; category: { name: string } | null } }[];
  recentCustomers: AdminCustomer[];
  upcomingEvents: { id: string; title: string; eventDate: string | null; eventType: string | null; owner: { name: string }; invitation: { status: InvitationStatus; slug: string } | null; _count: { guests: number } }[];
  templatesByCategory: { name: string; slug: string; templates: number }[];
  trends: TrendPoint[];
}
export interface AdminEventRow {
  id: string; title: string; eventType: string | null; status: EventStatus; eventDate: string | null; venue: string | null; createdAt: string;
  owner: { id: string; name: string; email: string };
  invitation: { id: string; slug: string; status: InvitationStatus; viewCount: number; template: { name: string } } | null;
  _count: { guests: number };
}
export interface AdminPaymentRow {
  id: string; reference: string; amount: number; currency: string; method: string; status: 'SUCCEEDED' | 'FAILED' | 'REFUNDED'; cardLast4: string | null; createdAt: string;
  customer: { id: string; name: string; email: string };
  template: { id: string; name: string; category: { name: string } | null };
  invitation: { id: string; slug: string; status: InvitationStatus; event: { id: string; title: string } } | null;
}
export interface AdminPaymentSummary {
  currency: string; paymentsEnabled: boolean;
  revenue: { currency: string; amount: number; payments: number }[];
  topTemplates: { templateId: string; name: string; amount: number; payments: number }[];
}

export interface AdminInvitationRow {
  id: string; slug: string; status: InvitationStatus; publishedAt: string | null; viewCount: number; updatedAt: string;
  template: { id: string; name: string; category: { name: string } | null };
  event: { id: string; title: string; eventDate: string | null; status: EventStatus; owner: { id: string; name: string; email: string }; _count: { guests: number } };
}
export interface AdminGuestRow {
  id: string; title: string; eventDate: string | null; status: EventStatus; owner: { name: string }; invitation: { status: InvitationStatus } | null;
  totalGuests: number; byStatus: Record<RsvpStatus, number>; expectedAttendees: number; responseRate: number;
}
export interface AdminAnalytics {
  totals: AdminStats['rsvp'];
  trend: TrendPoint[];
  byCategory: { category: string; byStatus: Record<RsvpStatus, number> }[];
  topEvents: { id: string; title: string; owner: string; guests: number; responded: number; attending: number }[];
  sources: { source: string; count: number }[];
}
export type TemplateInput = Partial<{
  name: string; slug: string; description: string | null; style: string | null; categoryId: string; theme: Partial<SiteTheme>;
  settings: Partial<{ customer: Partial<AdminTemplate['settings']['customer']>; rsvp: Partial<AdminTemplate['settings']['rsvp']> }>;
  thumbnailUrl: string | null; sortOrder: number; price: number; sampleData: Record<string, unknown>; withStarterSections: boolean;
}>;
export type CategoryInput = Partial<Pick<Category, 'name' | 'slug' | 'description' | 'isActive' | 'sortOrder' | 'display'>>;
type PageParams = { page?: number; pageSize?: number; q?: string; status?: string };

/** Admin API (every endpoint requires the ADMIN role server-side). */
export const adminApi = {
  dashboard: () => data(api.get<AdminDashboard>('/admin/dashboard')),
  analytics: () => data(api.get<AdminAnalytics>('/admin/analytics')),

  customers: (params: PageParams) => data(api.get<Paged<AdminCustomer>>('/admin/customers', { params })),
  customer: (id: string) => data(api.get<AdminCustomerDetail>(`/admin/customers/${id}`)),
  setCustomerActive: (id: string, isActive: boolean) => data(api.patch(`/admin/customers/${id}/status`, { isActive })),

  categories: () => data(api.get<Category[]>('/admin/categories')),
  createCategory: (b: CategoryInput) => data(api.post<Category>('/admin/categories', b)),
  updateCategory: (id: string, b: CategoryInput) => data(api.patch<Category>(`/admin/categories/${id}`, b)),
  deleteCategory: (id: string) => api.delete(`/admin/categories/${id}`),

  templates: (params: PageParams & { categoryId?: string; sort?: string }) =>
    data(api.get<Paged<AdminTemplate> & { counts: Record<TemplateStatus, number> }>('/admin/templates', { params })),
  template: (id: string) => data(api.get<AdminTemplate>(`/admin/templates/${id}`)),
  createTemplate: (b: TemplateInput) => data(api.post<AdminTemplate>('/admin/templates', b)),
  updateTemplate: (id: string, b: TemplateInput) => data(api.patch<AdminTemplate>(`/admin/templates/${id}`, b)),
  saveStructure: (id: string, body: { sections: TemplateSection[]; fields: TemplateField[] }) => data(api.put<AdminTemplate>(`/admin/templates/${id}/structure`, body)),
  setTemplateStatus: (id: string, status: TemplateStatus) => data(api.patch<AdminTemplate>(`/admin/templates/${id}/status`, { status })),
  duplicateTemplate: (id: string) => data(api.post<AdminTemplate>(`/admin/templates/${id}/duplicate`)),
  previewTemplate: (id: string) => data(api.get<SitePayload>(`/admin/templates/${id}/preview`)),
  deleteTemplate: (id: string) => api.delete(`/admin/templates/${id}`),

  requests: (params: PageParams & { categoryId?: string }) => data(api.get<Paged<TemplateRequest> & { counts: Record<RequestStatus, number> }>('/admin/template-requests', { params })),
  request: (id: string) => data(api.get<TemplateRequest>(`/admin/template-requests/${id}`)),
  reviewRequest: (id: string, status: RequestStatus, message?: string) => data(api.patch<TemplateRequest>(`/admin/template-requests/${id}/status`, { status, ...(message ? { message } : {}) })),
  noteRequest: (id: string, message: string) => data(api.post<TemplateRequest>(`/admin/template-requests/${id}/notes`, { message })),
  messageRequest: (id: string, message: string) => data(api.post<TemplateRequest>(`/admin/template-requests/${id}/messages`, { message })),

  events: (params: PageParams) => data(api.get<Paged<AdminEventRow>>('/admin/events', { params })),
  payments: (params: PageParams & { templateId?: string; range?: string }) => data(api.get<Paged<AdminPaymentRow> & { summary: AdminPaymentSummary }>('/admin/payments', { params })),
  invitations: (params: PageParams & { templateId?: string }) => data(api.get<Paged<AdminInvitationRow>>('/admin/invitations', { params })),
  unpublishInvitation: (id: string) => data(api.patch(`/admin/invitations/${id}/unpublish`)),
  guests: (params: PageParams) => data(api.get<Paged<AdminGuestRow>>('/admin/guests', { params })),

  media: (params: { page?: number; pageSize?: number; scope?: MediaScope; templateId?: string }) =>
    data(api.get<Paged<MediaItem> & { storage: { files: number; bytes: number } }>('/admin/media', { params })),
  uploadMedia: (file: File, scope: 'TEMPLATE' | 'LIBRARY', templateId?: string) =>
    data(api.post<MediaItem>('/admin/media', upload(file, { scope, ...(templateId ? { templateId } : {}) }))),
  deleteMedia: (id: string) => api.delete(`/admin/media/${id}`),

  settings: () => data(api.get<PlatformSettings>('/admin/settings')),
  updateSettings: (b: Partial<PlatformSettings>) => data(api.put<PlatformSettings>('/admin/settings', b)),
};

export const profileApi = {
  update: (name: string) => data(api.patch<{ user: { name: string } }>('/auth/me', { name })),
  changePassword: (currentPassword: string, password: string, confirmPassword: string) =>
    data(api.post<{ message: string }>('/auth/change-password', { currentPassword, password, confirmPassword })),
  logoutAll: () => data(api.post<{ message: string }>('/auth/logout-all')),
};

/** Public invitation websites — no authentication. */
export const publicApi = {
  invite: (slug: string, guestToken?: string | null) =>
    data(api.get<SitePayload>(`/public/invites/${encodeURIComponent(slug)}`, { params: guestToken ? { g: guestToken } : {} })),
  rsvp: (slug: string, body: RsvpInput) => data(api.post<SitePayload>(`/public/invites/${encodeURIComponent(slug)}/rsvp`, body)),
  resolveGuestLink: (token: string) => data(api.get<{ slug: string }>(`/public/guest-links/${encodeURIComponent(token)}`)),
  settings: () => data(api.get<Pick<PlatformSettings, 'siteName' | 'supportEmail' | 'allowRegistration'>>('/public/settings')),
};

export type { Activity };

/** Uploaded files are served by the API under /uploads (local driver) or are absolute (Cloudinary). */
export const assetUrl = (path?: string | null) => (!path ? undefined : /^https?:\/\//.test(path) || path.startsWith('/templates/') ? path : `${import.meta.env.VITE_API_URL ?? ''}${path}`);
