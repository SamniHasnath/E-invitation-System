import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from './LoginPage';
import { apiError, makeAuth, makeUser, renderPage } from '../../test/utils';

const fill = async (email: string, password: string) => {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText('Email address'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: /sign in/i }));
};

describe('LoginPage', () => {
  it('renders the branded heading and no role selector', () => {
    renderPage(<LoginPage />);
    expect(screen.getByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
    expect(screen.getByText(/sign in to manage your weddings/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /forgot password/i })).toHaveAttribute('href', '/forgot-password');
    expect(screen.getByRole('link', { name: /sign up/i })).toHaveAttribute('href', '/register');
  });

  it('shows required-field errors and does not call the API', async () => {
    const auth = makeAuth();
    renderPage(<LoginPage />, { auth });
    await fill('', '');
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('rejects an invalid email format', async () => {
    renderPage(<LoginPage />);
    await fill('not-an-email', 'whatever');
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
  });

  it('toggles password visibility', async () => {
    renderPage(<LoginPage />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(input).toHaveAttribute('type', 'text');
  });

  it('shows a loading state while signing in', async () => {
    const auth = makeAuth({ login: vi.fn(() => new Promise(() => {})) as never });
    renderPage(<LoginPage />, { auth });
    await fill('amara@example.com', 'Celebrate2026');
    const button = screen.getByRole('button', { name: /signing in/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('shows a friendly error for invalid credentials', async () => {
    const auth = makeAuth({ login: vi.fn().mockRejectedValue(apiError(401, 'INVALID_CREDENTIALS')) });
    renderPage(<LoginPage />, { auth });
    await fill('amara@example.com', 'Wrong2026');
    expect(await screen.findByText('We couldn’t sign you in')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });

  it('shows the disabled-account state', async () => {
    const auth = makeAuth({ login: vi.fn().mockRejectedValue(apiError(403, 'ACCOUNT_DISABLED')) });
    renderPage(<LoginPage />, { auth });
    await fill('amara@example.com', 'Celebrate2026');
    expect(await screen.findByText('Account disabled')).toBeInTheDocument();
  });

  it('offers to resend verification for unverified emails', async () => {
    const auth = makeAuth({ login: vi.fn().mockRejectedValue(apiError(403, 'EMAIL_NOT_VERIFIED')) });
    renderPage(<LoginPage />, { auth });
    await fill('amara@example.com', 'Celebrate2026');
    expect(await screen.findByRole('link', { name: /resend verification/i })).toHaveAttribute('href', '/verify-email?email=amara%40example.com');
  });

  it.each([
    ['ADMIN', 'Admin dashboard'],
    ['CUSTOMER', 'Customer dashboard'],
  ] as const)('redirects a %s to their dashboard after login', async (role, landing) => {
    const auth = makeAuth({ login: vi.fn().mockResolvedValue(makeUser({ role })) });
    renderPage(<LoginPage />, { auth });
    await fill('someone@example.com', 'Celebrate2026');
    await waitFor(() => expect(screen.getByText(landing)).toBeInTheDocument());
  });
});
