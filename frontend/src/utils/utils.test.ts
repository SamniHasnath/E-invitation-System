import { describe, expect, it } from 'vitest';
import { passwordStrength, validateConfirm, validateEmail, validateNewPassword } from './validation';
import { safeRedirect } from './roles';

describe('validation', () => {
  it('validates emails', () => {
    expect(validateEmail('')).toBe('Email is required');
    expect(validateEmail('nope')).toBe('Enter a valid email address');
    expect(validateEmail('a@b.co')).toBeUndefined();
  });

  it('enforces the same password policy as the API', () => {
    expect(validateNewPassword('short')).toBeDefined();
    expect(validateNewPassword('alllowercase1')).toBeDefined();
    expect(validateNewPassword('Celebrate2026')).toBeUndefined();
    expect(validateConfirm('a', 'b')).toBe('Passwords do not match');
    expect(passwordStrength('Celebrate2026!x').label).toBe('Strong');
  });
});

describe('safeRedirect', () => {
  it('only honours internal paths within the role’s own area', () => {
    expect(safeRedirect('/customer/events', 'CUSTOMER')).toBe('/customer/events');
    expect(safeRedirect('/admin/customers', 'CUSTOMER')).toBe('/customer/dashboard');
    expect(safeRedirect('https://evil.example', 'ADMIN')).toBe('/admin/dashboard');
    expect(safeRedirect('//evil.example', 'ADMIN')).toBe('/admin/dashboard');
    expect(safeRedirect(undefined, 'ADMIN')).toBe('/admin/dashboard');
  });
});
