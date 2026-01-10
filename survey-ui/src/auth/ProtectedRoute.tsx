import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from './auth.store';
import type { UserRole } from './auth.types';

export default function ProtectedRoute({ roles }: { roles?: UserRole[] }) {
  const { token, user } = useAuthStore();

  if (!token || !user) return <Navigate to="/login" replace />;

  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;

  return <Outlet />;
}
