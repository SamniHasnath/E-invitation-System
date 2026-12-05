import type { SitePayload, SiteTheme } from '../site/types';

export type RsvpStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'MAYBE';
export type TemplateStatus = 'DRAFT' | 'PUBLISHED' | 'INACTIVE' | 'ARCHIVED';
export type RequestStatus = 'PENDING' | 'NEEDS_INFORMATION' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type EventStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type InvitationStatus = 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED';
export type GuestInvitationStatus = 'NOT_SENT' | 'SENT' | 'VIEWED' | 'RESPONDED';
export type RsvpSource = 'GUEST_LINK' | 'OPEN_RSVP' | 'HOST';
export type MediaScope = 'TEMPLATE' | 'LIBRARY' | 'EVENT' | 'PROFILE';

export type SectionType =
  | 'OPENING' | 'HERO' | 'INTRO' | 'COUNTDOWN' | 'STORY' | 'GALLERY' | 'EVENT_DETAILS' | 'SCHEDULE'
  | 'SPEAKERS' | 'SPONSORS' | 'LOCATION' | 'DRESS_CODE' | 'GIFTS' | 'RSVP' | 'FAQ' | 'CONTACT' | 'FOOTER' | 'MUSIC' | 'WISHES';
export type FieldType = 'TEXT' | 'TEXTAREA' | 'DATE' | 'TIME' | 'DATETIME' | 'IMAGE' | 'GALLERY' | 'URL' | 'NUMBER' | 'SELECT' | 'COLOR' | 'EMAIL' | 'PHONE' | 'LIST';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  isSystem: boolean;
  display: { accent?: string; icon?: string; tagline?: string };
  sortOrder: number;
  publishedTemplates?: number;
  _count?: { templates: number };
}

export interface TemplateSettings {
  customer: { colors: boolean; fonts: boolean; sections: boolean };
  rsvp: { collectAttendingCount: boolean; collectDietary: boolean; collectMessage: boolean; maxPartySize: number; allowOpenRsvp: boolean };
}

export interface TemplateSection {
  id?: string;
  type: SectionType;
  title: string | null;
  subtitle: string | null;
  body: string | null;
  isEnabled: boolean;
  customerCanHide: boolean;
  sortOrder?: number;
  config: Record<string, unknown>;
  style: Record<string, unknown>;
}

export interface TemplateField {
  id?: string;
  key: string;
  label: string;
  type: FieldType;
  groupName: string | null;
  helpText: string | null;
  placeholder: string | null;
  isRequired: boolean;
  isEditable: boolean;
  isVisible: boolean;
  defaultValue: unknown;
  validation: { minLength?: number; maxLength?: number; min?: number; max?: number };
  options: string[];
}

type CategoryRef = { id: string; name: string; slug: string } | null;

/** Customer catalogue card. */
export interface CatalogTemplate {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  style: string | null;
  thumbnailUrl: string | null;
  theme: SiteTheme;
  category: CategoryRef;
  sectionCount: number;
  /** Price to publish, whole currency units (0 = free). */
  price: number;
  currency: string;
}

export interface CatalogTemplateDetail extends CatalogTemplate {
  customization: TemplateSettings['customer'];
  editableFields: { key: string; label: string; type: FieldType; groupName: string | null; isRequired: boolean }[];
  preview: SitePayload;
}

/** Admin template (library card or builder). */
export interface AdminTemplate {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  style: string | null;
  status: TemplateStatus;
  thumbnailUrl: string | null;
  theme: SiteTheme;
  settings: TemplateSettings;
  sampleData: Record<string, unknown>;
  sortOrder: number;
  price: number;
  categoryId: string | null;
  category: CategoryRef;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  sections?: TemplateSection[];
  fields?: TemplateField[];
  _count: { sections: number; fields: number; requests: number; invitations: number };
}

export interface Activity {
  id: string;
  actorRole: 'ADMIN' | 'CUSTOMER';
  actorName: string;
  type: 'SUBMITTED' | 'UPDATED' | 'STATUS_CHANGED' | 'MESSAGE' | 'NOTE';
  status: RequestStatus | null;
  message: string | null;
  isInternal?: boolean;
  createdAt: string;
}

export interface RequestDetails {
  hostNames?: string; brideName?: string; groomName?: string; partnerOne?: string; partnerTwo?: string;
  celebrantName?: string; age?: string; years?: string; companyName?: string;
}

export interface TemplateRequest {
  id: string;
  status: RequestStatus;
  templateId: string;
  eventTitle: string;
  eventDate: string | null;
  venue: string | null;
  venueAddress: string | null;
  guestEstimate: number | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  message: string | null;
  specialRequirements: string | null;
  photoPreferences: string | null;
  details: RequestDetails;
  responseNote: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  eventId: string | null;
  createdAt: string;
  updatedAt: string;
  template: { id: string; name: string; style: string | null; status: TemplateStatus; theme: SiteTheme; category: CategoryRef };
  event: { id: string; title: string; invitation: { id: string; slug: string; status: InvitationStatus } | null } | null;
  activities?: Activity[];
  customer?: { id: string; name: string; email: string; createdAt?: string };
  allowedTransitions?: RequestStatus[];
}

export interface EventItem {
  id: string;
  title: string;
  eventType: string | null;
  hostNames: string | null;
  message: string | null;
  eventDate: string | null;
  endDate: string | null;
  venue: string | null;
  venueAddress: string | null;
  mapUrl: string | null;
  dressCode: string | null;
  rsvpDeadline: string | null;
  coverImageUrl: string | null;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
  guestCount: number;
  requestId: string | null;
  invitation: { id: string; slug: string; status: InvitationStatus; viewCount: number; publishedAt: string | null; template: { id: string; name: string; style: string | null; theme: SiteTheme } } | null;
  stats?: RsvpSummary;
}

export interface InvitationSettings {
  allowOpenRsvp: boolean;
  collectAttendingCount: boolean;
  collectDietary: boolean;
  collectMessage: boolean;
  allowUpdates: boolean;
  maxPartySize: number;
}

export interface InvitationListItem {
  id: string;
  slug: string;
  status: InvitationStatus;
  publishedAt: string | null;
  viewCount: number;
  updatedAt: string;
  url: string;
  theme: Partial<SiteTheme>;
  responses: number;
  paid: boolean;
  price: number;
  event: { id: string; title: string; eventDate: string | null; venue: string | null; status: EventStatus; _count: { guests: number } };
  template: { id: string; name: string; style: string | null; theme: SiteTheme; category: { name: string; slug: string } | null };
}

/** Editor view of one invitation. */
export interface PaymentReceipt { reference: string; amount: number; currency: string; cardLast4: string | null; method: string; createdAt: string }

export interface InvitationDetail {
  /** Customers edit for free and pay the template price to publish. */
  payment: { price: number; currency: string; paid: boolean; paidAt: string | null; receipt: PaymentReceipt | null };
  id: string;
  slug: string;
  status: InvitationStatus;
  publishedAt: string | null;
  viewCount: number;
  updatedAt: string;
  url: string;
  theme: Partial<SiteTheme>;
  sectionOverrides: Record<string, { hidden: boolean }>;
  settings: InvitationSettings;
  event: { id: string; title: string; status: EventStatus };
  values: Record<string, unknown>;
  template: {
    id: string; name: string; style: string | null; theme: SiteTheme; category: CategoryRef;
    customization: TemplateSettings['customer'];
    sections: { id: string; type: SectionType; title: string | null; customerCanHide: boolean }[];
    fields: Omit<TemplateField, 'isEditable' | 'isVisible' | 'id'>[];
  };
  missingRequired: { key: string; label: string }[];
}

export interface Guest {
  id: string;
  eventId: string;
  name: string;
  email: string | null;
  phone: string | null;
  companyName: string | null;
  jobTitle: string | null;
  groupName: string | null;
  partySize: number;
  rsvpStatus: RsvpStatus;
  attendingCount: number | null;
  dietary: string | null;
  rsvpMessage: string | null;
  notes: string | null;
  tableNumber: string | null;
  source: RsvpSource;
  sentAt: string | null;
  invitationOpenedAt: string | null;
  respondedAt: string | null;
  createdAt: string;
  invitationStatus: GuestInvitationStatus;
  inviteUrl: string | null;
}

export interface RsvpResponse {
  id: string;
  status: RsvpStatus;
  attendingCount: number | null;
  dietary: string | null;
  message: string | null;
  source: RsvpSource;
  createdAt: string;
  guest: { id: string; name: string; groupName: string | null };
}

export interface RsvpSummary {
  totalGuests: number;
  invitedPeople: number;
  invited: number;
  expectedAttendees: number;
  opened: number;
  responded: number;
  responseRate: number;
  byStatus: Record<RsvpStatus, number>;
}

export interface TrendPoint { date: string; ACCEPTED: number; DECLINED: number; MAYBE: number; websites?: number }

export interface CustomerAnalytics {
  totals: RsvpSummary & { events: number; views: number };
  events: (RsvpSummary & { id: string; title: string; eventDate: string | null; status: EventStatus; invitationStatus: InvitationStatus | null; views: number })[];
  groups: (RsvpSummary & { group: string })[];
  trend: TrendPoint[];
}

export interface MediaItem {
  id: string;
  scope: MediaScope;
  url: string;
  mimeType: string;
  sizeBytes: number;
  originalName: string | null;
  createdAt: string;
  templateId: string | null;
  eventId: string | null;
  template?: { id: string; name: string } | null;
}

export interface PlatformSettings {
  siteName: string;
  supportEmail: string;
  allowRegistration: boolean;
  maxGuestsPerEvent: number;
  maxEventsPerCustomer: number;
  currency: string;
  paymentsEnabled: boolean;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// ------------------------------------------------------------------ labels

export const RSVP_LABELS: Record<RsvpStatus, string> = { PENDING: 'Awaiting reply', ACCEPTED: 'Attending', DECLINED: 'Declined', MAYBE: 'Maybe' };
export const TEMPLATE_STATUS_LABELS: Record<TemplateStatus, string> = { DRAFT: 'Draft', PUBLISHED: 'Published', INACTIVE: 'Inactive', ARCHIVED: 'Archived' };
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  PENDING: 'Pending review', NEEDS_INFORMATION: 'Needs information', APPROVED: 'Approved', REJECTED: 'Rejected', CANCELLED: 'Cancelled',
};
export const EVENT_STATUS_LABELS: Record<EventStatus, string> = { ACTIVE: 'Active', COMPLETED: 'Completed', CANCELLED: 'Cancelled' };
export const INVITATION_STATUS_LABELS: Record<InvitationStatus, string> = { DRAFT: 'Draft', PUBLISHED: 'Live', UNPUBLISHED: 'Offline' };
export const GUEST_INVITE_LABELS: Record<GuestInvitationStatus, string> = { NOT_SENT: 'Not sent', SENT: 'Sent', VIEWED: 'Viewed', RESPONDED: 'Responded' };
export const SOURCE_LABELS: Record<RsvpSource, string> = { GUEST_LINK: 'Personal link', OPEN_RSVP: 'Open RSVP', HOST: 'Recorded by host' };

export const SECTION_LABELS: Record<SectionType, string> = {
  OPENING: 'Opening screen', HERO: 'Hero', INTRO: 'Introduction', COUNTDOWN: 'Countdown', STORY: 'Story', GALLERY: 'Gallery',
  EVENT_DETAILS: 'Event details', SCHEDULE: 'Schedule / timeline', SPEAKERS: 'Speakers', SPONSORS: 'Sponsors & partners', LOCATION: 'Location & map', DRESS_CODE: 'Dress code',
  GIFTS: 'Gifts', RSVP: 'RSVP', FAQ: 'Questions & answers', CONTACT: 'Contact', FOOTER: 'Footer',
  MUSIC: 'Music / song', WISHES: 'Wishes wall',
};
export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  TEXT: 'Text', TEXTAREA: 'Long text', DATE: 'Date', TIME: 'Time', DATETIME: 'Date & time', IMAGE: 'Image', GALLERY: 'Image gallery',
  URL: 'Link (URL)', NUMBER: 'Number', SELECT: 'Choice list', COLOR: 'Colour', EMAIL: 'Email', PHONE: 'Phone', LIST: 'List of items',
};
/** Field keys bound to the event (must keep these types). */
export const CORE_FIELD_TYPES: Record<string, FieldType> = {
  title: 'TEXT', hostNames: 'TEXT', message: 'TEXTAREA', eventDate: 'DATETIME', endDate: 'DATETIME', venue: 'TEXT',
  venueAddress: 'TEXTAREA', mapUrl: 'URL', dressCode: 'TEXT', rsvpDeadline: 'DATETIME', coverImage: 'IMAGE',
};
