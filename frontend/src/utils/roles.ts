import type { Role } from '../auth/types';

/** Where each role lands after signing in. */
export const ROLE_HOME: Record<Role, string> = {
  ADMIN: '/admin/dashboard',
  CUSTOMER: '/customer/dashboard',
};

export const homeFor = (role?: Role | null) => (role ? ROLE_HOME[role] : '/login');

/**
 * Only honour a post-login redirect if it is an internal path the role may
 * visit — prevents open redirects and sending admins into customer routes.
 */
export function safeRedirect(from: unknown, role: Role): string {
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) return ROLE_HOME[role];
  const prefix = role === 'ADMIN' ? '/admin/' : '/customer/';
  return from.startsWith(prefix) ? from : ROLE_HOME[role];
}
