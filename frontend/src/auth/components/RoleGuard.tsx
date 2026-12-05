import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { Role } from '../types';

/**
 * Renders child routes only for the allowed roles; otherwise sends the user to
 * /unauthorized WITHOUT rendering the protected page. Must sit inside
 * <ProtectedRoute>. UX only — every API endpoint enforces roles server-side.
 */
export function RoleGuard({ allow }: { allow: Role[] }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!allow.includes(user.role)) return <Navigate to="/unauthorized" replace />;
  return <Outlet />;
}
