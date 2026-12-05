import { api, refreshAccessToken } from '../../services/api/client';
import { tokenStore } from '../../services/api/tokenStore';
import type { AuthResponse, MessageResponse, RegisterPayload, RegisterResponse, User } from '../types';

/** Thin, typed wrapper over the /api/auth endpoints. */
export const authService = {
  async login(email: string, password: string): Promise<User> {
    const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
    tokenStore.set(data.accessToken);
    return data.user;
  },

  async register(payload: RegisterPayload): Promise<RegisterResponse> {
    const { data } = await api.post<RegisterResponse>('/auth/register', payload);
    return data;
  },

  /** Restores a session after page load using the HTTP-only refresh cookie. */
  async restoreSession(): Promise<User | null> {
    const token = await refreshAccessToken();
    if (!token) return null;
    const { data } = await api.get<{ user: User }>('/auth/me');
    return data.user;
  },

  async me(): Promise<User> {
    const { data } = await api.get<{ user: User }>('/auth/me');
    return data.user;
  },

  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } finally {
      tokenStore.clear();
    }
  },

  async forgotPassword(email: string) {
    const { data } = await api.post<MessageResponse>('/auth/forgot-password', { email });
    return data;
  },

  async validateResetToken(token: string) {
    const { data } = await api.post<{ valid: boolean }>('/auth/reset-password/validate', { token });
    return data.valid;
  },

  async resetPassword(token: string, password: string, confirmPassword: string) {
    const { data } = await api.post<MessageResponse>('/auth/reset-password', { token, password, confirmPassword });
    return data;
  },

  async verifyEmail(token: string) {
    const { data } = await api.post<MessageResponse & { alreadyVerified: boolean }>('/auth/verify-email', { token });
    return data;
  },

  async resendVerification(email: string) {
    const { data } = await api.post<MessageResponse>('/auth/resend-verification', { email });
    return data;
  },
};
