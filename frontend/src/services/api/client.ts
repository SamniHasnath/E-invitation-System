import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { tokenStore } from './tokenStore';

const baseURL = `${import.meta.env.VITE_API_URL ?? ''}/api`;

/**
 * Shared Axios instance.
 *  - withCredentials: sends the HTTP-only refresh cookie to /api/auth/*.
 *  - X-Requested-With: required by the API's CSRF check on cookie endpoints.
 *  - Attaches the in-memory access token.
 *  - On 401, performs ONE refresh (shared by concurrent requests) and retries.
 */
export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'X-Requested-With': 'XMLHttpRequest' },
  timeout: 15_000,
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

// --------------------------------------------------------------- refresh flow

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

let refreshPromise: Promise<string | null> | null = null;
let onSessionExpired: (() => void) | null = null;

/** AuthContext registers a callback so it can clear state when refresh fails. */
export const setSessionExpiredHandler = (handler: (() => void) | null) => {
  onSessionExpired = handler;
};

/** Single-flight refresh: concurrent 401s share one /auth/refresh call. */
export function refreshAccessToken(): Promise<string | null> {
  refreshPromise ??= api
    .post<{ accessToken: string }>('/auth/refresh')
    .then((res) => {
      tokenStore.set(res.data.accessToken);
      return res.data.accessToken;
    })
    .catch(() => {
      tokenStore.clear();
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

// Auth endpoints never trigger an automatic refresh-and-retry.
const NO_RETRY = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const url = config?.url ?? '';
    if (error.response?.status !== 401 || !config || config._retried || NO_RETRY.some((p) => url.includes(p))) {
      throw error;
    }
    config._retried = true;
    const token = await refreshAccessToken();
    if (!token) {
      onSessionExpired?.();
      throw error;
    }
    config.headers.set('Authorization', `Bearer ${token}`);
    return api(config);
  },
);
