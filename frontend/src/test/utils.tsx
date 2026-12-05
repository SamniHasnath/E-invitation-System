import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router-dom';
import { AxiosError, AxiosHeaders } from 'axios';
import { vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '../auth/context/AuthContext';
import type { User } from '../auth/types';

export const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'u1',
  name: 'Amara Perera',
  email: 'amara@example.com',
  role: 'CUSTOMER',
  isActive: true,
  emailVerified: true,
  createdAt: new Date().toISOString(),
  ...overrides,
});

export const makeAuth = (overrides: Partial<AuthContextValue> = {}): AuthContextValue => ({
  user: null,
  status: 'unauthenticated',
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshUser: vi.fn(),
  ...overrides,
});

/** Renders routes inside a memory router with an injected auth state. */
export function renderRoutes(routes: RouteObject[], { auth = makeAuth(), path = '/' }: { auth?: AuthContextValue; path?: string } = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const utils = render(
    <AuthContext.Provider value={auth}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );
  return { ...utils, router };
}

export const renderPage = (element: ReactElement, opts: { auth?: AuthContextValue; path?: string } = {}) =>
  renderRoutes(
    [
      { path: opts.path ?? '/', element },
      { path: '/admin/dashboard', element: <p>Admin dashboard</p> },
      { path: '/customer/dashboard', element: <p>Customer dashboard</p> },
    ],
    opts,
  );

/** Builds an error shaped exactly like an Axios error from our API. */
export const apiError = (status: number, code: string, message = 'Error', errors?: Record<string, string[]>) =>
  new AxiosError(message, 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { statusCode: status, code, message, errors },
  });
