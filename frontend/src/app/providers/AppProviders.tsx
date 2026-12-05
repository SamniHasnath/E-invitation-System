import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from '../../auth/context/AuthContext';
import { ToastProvider } from '../../components/ui/Toast';
import { ThemeProvider } from './ThemeProvider';

/** Global providers. MotionConfig respects the OS "reduce motion" setting. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
    </MotionConfig>
    </ThemeProvider>
  );
}
