import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { authService } from '../services/authService';
import { setSessionExpiredHandler } from '../../services/api/client';
import { tokenStore } from '../../services/api/tokenStore';
import type { AuthStatus, RegisterPayload, RegisterResponse, User } from '../types';

export interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<RegisterResponse>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const CHANNEL = 'vv-auth';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Holds the signed-in user. The role here drives UI routing only —
 * every API endpoint re-checks authentication and role on the server.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const channel = useRef<BroadcastChannel | null>(null);

  const clearSession = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  // Restore the session once on load (silent refresh via HTTP-only cookie).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let restored = await authService.restoreSession().catch(() => null);
      // A second tab may have rotated the cookie at the same instant — retry once.
      if (!restored) {
        await sleep(300);
        restored = await authService.restoreSession().catch(() => null);
      }
      if (cancelled) return;
      if (restored) {
        setUser(restored);
        setStatus('authenticated');
      } else {
        clearSession();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Global hook: API client calls this when a refresh ultimately fails.
  useEffect(() => {
    setSessionExpiredHandler(clearSession);
    return () => setSessionExpiredHandler(null);
  }, [clearSession]);

  // Keep tabs in sync: signing out in one tab signs out the others.
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel(CHANNEL);
    bc.onmessage = (e) => e.data === 'logout' && clearSession();
    channel.current = bc;
    return () => bc.close();
  }, [clearSession]);

  const login = useCallback(async (email: string, password: string) => {
    const u = await authService.login(email, password);
    setUser(u);
    setStatus('authenticated');
    return u;
  }, []);

  const register = useCallback((payload: RegisterPayload) => authService.register(payload), []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      channel.current?.postMessage('logout');
      clearSession();
    }
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    setUser(await authService.me());
  }, []);

  const value = useMemo(
    () => ({ user, status, login, register, logout, refreshUser }),
    [user, status, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
