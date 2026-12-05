/**
 * Password policy shared by registration and reset.
 * Mirrors frontend/src/utils/validation.ts so both sides agree.
 */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;
export const PASSWORD_MESSAGE =
  'Password must be 8–128 characters and include an uppercase letter, a lowercase letter and a number';
