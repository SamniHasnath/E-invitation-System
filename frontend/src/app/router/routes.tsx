import { Navigate, Outlet, type RouteObject } from 'react-router-dom';
import type { ComponentType } from 'react';
import { GuestRoute } from '../../auth/components/GuestRoute';
import { ProtectedRoute } from '../../auth/components/ProtectedRoute';
import { RoleGuard } from '../../auth/components/RoleGuard';
import type { NavItem } from '../../components/layout/DashboardLayout';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { UnauthorizedPage } from '../../pages/UnauthorizedPage';
import { NotFoundPage } from '../../pages/NotFoundPage';


/** Route-level code splitting: portals and the public site load only what they need. */
const page = <M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M) => ({
  lazy: async () => ({ Component: (await load())[name] as ComponentType }),
});

const ADMIN_NAV: NavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: Icon.Dashboard },
  { to: '/admin/customers', label: 'Customers', icon: Icon.Users },
  { to: '/admin/categories', label: 'Categories', icon: MoreIcons.Tag },
  { to: '/admin/templates', label: 'Template Library', icon: Icon.Template },
  { to: '/admin/builder', label: 'Template Builder', icon: MoreIcons.Wand },
  { to: '/admin/events', label: 'Events', icon: Icon.Calendar },
  { to: '/admin/invitations', label: 'Invitations', icon: MoreIcons.Globe },
  { to: '/admin/payments', label: 'Payments', icon: MoreIcons.Card },
  { to: '/admin/guests', label: 'Guest Management', icon: Icon.Guests },
  { to: '/admin/analytics', label: 'RSVP Analytics', icon: Icon.Chart },
  { to: '/admin/media', label: 'Media Library', icon: MoreIcons.Image },
  { to: '/admin/settings', label: 'Settings', icon: MoreIcons.Settings },
];

const CUSTOMER_NAV: NavItem[] = [
  { to: '/customer/dashboard', label: 'Dashboard', icon: Icon.Dashboard },
  { to: '/customer/templates', label: 'Browse Templates', icon: Icon.Template },
  { to: '/customer/events', label: 'My Events', icon: Icon.Calendar },
  { to: '/customer/invitations', label: 'My Invitation Websites', icon: MoreIcons.Globe },
  { to: '/customer/editor', label: 'Invitation Editor', icon: MoreIcons.Edit },
  { to: '/customer/guests', label: 'Guest Management', icon: Icon.Guests },
  { to: '/customer/analytics', label: 'RSVP Analytics', icon: Icon.Chart },
  { to: '/customer/profile', label: 'Profile', icon: MoreIcons.User },
  { to: '/customer/settings', label: 'Settings', icon: MoreIcons.Settings },
];


/**
 * Route map.
 *  public (guest-only) → /login /register /forgot-password
 *  public (any)        → /reset-password /verify-email (links from email)
 *  public templates    → /templates, /templates/:id/preview (free live preview)
 *  public websites     → /invite/:slug (invitation website + RSVP), /i/:token (legacy personal links)
 *  ADMIN only          → /admin/*
 *  CUSTOMER only       → /customer/*
 * The API enforces every rule again server-side; these guards are for UX only.
 */
export const routes: RouteObject[] = [
  { path: '/', ...page(() => import('../../pages/HomePage'), 'HomePage') },
  { path: '/templates', ...page(() => import('../../pages/PublicTemplatesPage'), 'PublicTemplatesPage') },
  { path: '/templates/:id/preview', ...page(() => import('../../pages/TemplateLivePreviewPage'), 'TemplateLivePreviewPage') },
  { path: '/invite/:slug', ...page(() => import('../../guest/InvitePage'), 'InvitePage') },
  { path: '/i/:token', ...page(() => import('../../guest/InvitePage'), 'LegacyInviteRedirect') },
  {
    lazy: async () => { const { AuthLayout } = await import('../../auth/components/AuthLayout'); return { element: <AuthLayout><Outlet /></AuthLayout> }; },
    children: [
      {
        element: <GuestRoute />,
        children: [
          { path: '/login', ...page(() => import('../../auth/pages/LoginPage'), 'LoginPage') },
          { path: '/register', ...page(() => import('../../auth/pages/RegisterPage'), 'RegisterPage') },
          { path: '/forgot-password', ...page(() => import('../../auth/pages/ForgotPasswordPage'), 'ForgotPasswordPage') },
        ],
      },
      { path: '/reset-password', ...page(() => import('../../auth/pages/ResetPasswordPage'), 'ResetPasswordPage') },
      { path: '/verify-email', ...page(() => import('../../auth/pages/VerifyEmailPage'), 'VerifyEmailPage') },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/admin',
        element: <RoleGuard allow={['ADMIN']} />,
        children: [
          {
            lazy: async () => { const { DashboardLayout } = await import('../../components/layout/DashboardLayout'); return { element: <DashboardLayout nav={ADMIN_NAV} areaLabel="Admin console" /> }; },
            children: [
              { index: true, element: <Navigate to="dashboard" replace /> },
              { path: 'dashboard', ...page(() => import('../../admin/dashboard/AdminDashboardPage'), 'AdminDashboardPage') },
              { path: 'customers', ...page(() => import('../../admin/pages/AdminCustomersPage'), 'AdminCustomersPage') },
              { path: 'customers/:id', ...page(() => import('../../admin/pages/AdminCustomerDetailPage'), 'AdminCustomerDetailPage') },
              { path: 'categories', ...page(() => import('../../admin/catalog/AdminCategoriesPage'), 'AdminCategoriesPage') },
              { path: 'templates', ...page(() => import('../../admin/catalog/AdminTemplatesPage'), 'AdminTemplatesPage') },
              { path: 'templates/new', element: <Navigate to="/admin/templates?new=1" replace /> },
              { path: 'templates/:id', ...page(() => import('../../admin/templates/TemplateBuilderPage'), 'TemplateBuilderPage') },
              { path: 'builder', ...page(() => import('../../pages/ChooserPages'), 'BuilderChooserPage') },
              { path: 'requests', ...page(() => import('../../admin/requests/AdminRequestsPages'), 'AdminRequestsPage') },
              { path: 'requests/:id', ...page(() => import('../../admin/requests/AdminRequestsPages'), 'AdminRequestDetailPage') },
              { path: 'events', ...page(() => import('../../admin/pages/AdminListPages'), 'AdminEventsPage') },
              { path: 'invitations', ...page(() => import('../../admin/pages/AdminListPages'), 'AdminInvitationsPage') },
              { path: 'payments', ...page(() => import('../../admin/pages/AdminPaymentsPage'), 'AdminPaymentsPage') },
              { path: 'guests', ...page(() => import('../../admin/pages/AdminListPages'), 'AdminGuestsPage') },
              { path: 'analytics', ...page(() => import('../../admin/pages/AdminAnalyticsPage'), 'AdminAnalyticsPage') },
              { path: 'media', ...page(() => import('../../admin/pages/AdminMediaPage'), 'AdminMediaPage') },
              { path: 'settings', ...page(() => import('../../admin/pages/AdminSettingsPage'), 'AdminSettingsPage') },
              { path: 'profile', ...page(() => import('../../pages/AccountPages'), 'ProfilePage') },
              { path: 'account', ...page(() => import('../../pages/AccountPages'), 'AccountSettingsPage') },
            ],
          },
        ],
      },
      {
        path: '/customer',
        element: <RoleGuard allow={['CUSTOMER']} />,
        children: [
          {
            lazy: async () => { const { DashboardLayout } = await import('../../components/layout/DashboardLayout'); return { element: <DashboardLayout nav={CUSTOMER_NAV} areaLabel="My studio" /> }; },
            children: [
              { index: true, element: <Navigate to="dashboard" replace /> },
              { path: 'dashboard', ...page(() => import('../../customer/dashboard/CustomerDashboardPage'), 'CustomerDashboardPage') },
              { path: 'templates', ...page(() => import('../../customer/pages/CustomerTemplatesPage'), 'CustomerTemplatesPage') },
              { path: 'start/:templateId', ...page(() => import('../../customer/invitations/StartFromTemplatePage'), 'StartFromTemplatePage') },
              // Template requests were removed: customers customise templates directly.
              { path: 'requests/*', element: <Navigate to="/customer/templates" replace /> },
              { path: 'events', ...page(() => import('../../customer/events/EventsListPage'), 'EventsListPage') },
              { path: 'events/:eventId', ...page(() => import('../../customer/events/EventDetailPage'), 'EventDetailPage') },
              { path: 'invitations', ...page(() => import('../../customer/invitations/InvitationsListPage'), 'InvitationsListPage') },
              { path: 'invitations/:id/edit', ...page(() => import('../../customer/invitations/InvitationEditorPage'), 'InvitationEditorPage') },
              { path: 'editor', ...page(() => import('../../pages/ChooserPages'), 'EditorChooserPage') },
              { path: 'guests', ...page(() => import('../../customer/pages/CustomerGuestsPage'), 'CustomerGuestsPage') },
              { path: 'analytics', ...page(() => import('../../customer/pages/CustomerAnalyticsPage'), 'CustomerAnalyticsPage') },
              { path: 'profile', ...page(() => import('../../pages/AccountPages'), 'ProfilePage') },
              { path: 'settings', ...page(() => import('../../pages/AccountPages'), 'AccountSettingsPage') },
            ],
          },
        ],
      },
      { path: '/unauthorized', element: <UnauthorizedPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];
