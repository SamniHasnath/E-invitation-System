import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RegisterPage } from './RegisterPage';
import { apiError, makeAuth, makeUser, renderPage } from '../../test/utils';

async function fillForm(values: Partial<{ name: string; email: string; password: string; confirm: string; terms: boolean }>) {
  const user = userEvent.setup();
  if (values.name) await user.type(screen.getByLabelText('Full name'), values.name);
  if (values.email) await user.type(screen.getByLabelText('Email address'), values.email);
  if (values.password) await user.type(screen.getByLabelText('Password'), values.password);
  if (values.confirm) await user.type(screen.getByLabelText('Confirm password'), values.confirm);
  if (values.terms) await user.click(screen.getByRole('checkbox'));
  await user.click(screen.getByRole('button', { name: /create account/i }));
}

const VALID = { name: 'Amara Perera', email: 'amara@example.com', password: 'Celebrate2026', confirm: 'Celebrate2026', terms: true };

describe('RegisterPage', () => {
  it('validates every required field', async () => {
    const auth = makeAuth();
    renderPage(<RegisterPage />, { auth });
    await fillForm({});
    expect(screen.getByText('Please enter your full name')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByText('Please confirm your password')).toBeInTheDocument();
    expect(screen.getByText('Please accept the terms and conditions')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('flags a weak password and shows the strength checklist', async () => {
    renderPage(<RegisterPage />);
    await fillForm({ ...VALID, password: 'weakpass', confirm: 'weakpass' });
    expect(screen.getByText(/use 8\+ characters/i)).toBeInTheDocument();
    expect(screen.getByText('One uppercase letter')).toBeInTheDocument();
  });

  it('flags mismatched passwords', async () => {
    renderPage(<RegisterPage />);
    await fillForm({ ...VALID, confirm: 'Celebrate2025' });
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
  });

  it('never sends a role to the API', async () => {
    const register = vi.fn().mockResolvedValue({ user: makeUser(), requiresEmailVerification: true, message: '' });
    renderPage(<RegisterPage />, { auth: makeAuth({ register }) });
    await fillForm(VALID);
    expect(register).toHaveBeenCalledTimes(1);
    expect(register.mock.calls[0][0]).not.toHaveProperty('role');
  });

  it('shows the "email already registered" state', async () => {
    const register = vi.fn().mockRejectedValue(apiError(409, 'EMAIL_TAKEN'));
    renderPage(<RegisterPage />, { auth: makeAuth({ register }) });
    await fillForm(VALID);
    expect(await screen.findByText('An account with this email already exists.')).toBeInTheDocument();
  });

  it('shows the success state asking the user to verify their email', async () => {
    const register = vi.fn().mockResolvedValue({ user: makeUser(), requiresEmailVerification: true, message: '' });
    renderPage(<RegisterPage />, { auth: makeAuth({ register }) });
    await fillForm(VALID);
    expect(await screen.findByRole('heading', { name: 'Check your inbox' })).toBeInTheDocument();
    expect(screen.getByText('amara@example.com')).toBeInTheDocument();
  });
});
