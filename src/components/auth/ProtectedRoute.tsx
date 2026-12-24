import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { canAccessPath, getDefaultRouteForRole } from '../../utils/permissions.js';

type Props = {
  roles?: string[] | null;
};

export default function ProtectedRoute({ roles = null }: Props) {
  const { isAuthenticated, isLoading, user } = useAuth() as any;
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F6F5]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#DCE3E1] border-t-[#123E3A]" />
          <p className="text-[13px] font-medium text-[#5A6B78]">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const allowed = roles ? roles.includes(user.role) : canAccessPath(user, location.pathname);
  if (!allowed) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return <Outlet />;
}
