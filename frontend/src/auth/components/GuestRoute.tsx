import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { FullPageLoader } from '../../components/ui/FullPageLoader';
import { safeRedirect } from '../../utils/roles';

/** Login/registration pages: signed-in users are sent to their dashboard. */
export function GuestRoute() {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <FullPageLoader />;
  if (status === 'authenticated' && user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={safeRedirect(from, user.role)} replace />;
  }
  return <Outlet />;
}
