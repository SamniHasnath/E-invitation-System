import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import type { RouteObject } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleGuard } from './RoleGuard';
import { GuestRoute } from './GuestRoute';
import { makeAuth, makeUser, renderRoutes } from '../../test/utils';

const routes: RouteObject[] = [
  { element: <GuestRoute />, children: [{ path: '/login', element: <p>Login page</p> }] },
  {
    element: <ProtectedRoute />,
    children: [
      { element: <RoleGuard allow={['ADMIN']} />, children: [{ path: '/admin/dashboard', element: <p>Admin area</p> }] },
      { element: <RoleGuard allow={['CUSTOMER']} />, children: [{ path: '/customer/dashboard', element: <p>Customer area</p> }] },
      { path: '/unauthorized', element: <p>Unauthorized page</p> },
    ],
  },
];

const admin = makeAuth({ status: 'authenticated', user: makeUser({ role: 'ADMIN' }) });
const customer = makeAuth({ status: 'authenticated', user: makeUser({ role: 'CUSTOMER' }) });

describe('route protection', () => {
  it('shows a loader (not the page, not a redirect) while the session is restoring', () => {
    renderRoutes(routes, { auth: makeAuth({ status: 'loading' }), path: '/admin/dashboard' });
    expect(screen.getByText('Checking your session…')).toBeInTheDocument();
    expect(screen.queryByText('Admin area')).not.toBeInTheDocument();
  });

  it('redirects unauthenticated users to /login, remembering where they were going', () => {
    const { router } = renderRoutes(routes, { path: '/customer/dashboard' });
    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(router.state.location.state).toEqual({ from: '/customer/dashboard' });
  });

  it('renders the admin area for an ADMIN', () => {
    renderRoutes(routes, { auth: admin, path: '/admin/dashboard' });
    expect(screen.getByText('Admin area')).toBeInTheDocument();
  });

  it('renders the customer area for a CUSTOMER', () => {
    renderRoutes(routes, { auth: customer, path: '/customer/dashboard' });
    expect(screen.getByText('Customer area')).toBeInTheDocument();
  });

  it('sends a CUSTOMER away from admin routes without rendering them', () => {
    renderRoutes(routes, { auth: customer, path: '/admin/dashboard' });
    expect(screen.getByText('Unauthorized page')).toBeInTheDocument();
    expect(screen.queryByText('Admin area')).not.toBeInTheDocument();
  });

  it('sends an ADMIN away from customer routes', () => {
    renderRoutes(routes, { auth: admin, path: '/customer/dashboard' });
    expect(screen.getByText('Unauthorized page')).toBeInTheDocument();
  });

  it.each([
    [admin, 'Admin area'],
    [customer, 'Customer area'],
  ])('redirects signed-in users away from /login to their dashboard', (auth, landing) => {
    renderRoutes(routes, { auth, path: '/login' });
    expect(screen.getByText(landing)).toBeInTheDocument();
  });
});
