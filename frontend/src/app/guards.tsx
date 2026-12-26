import { Navigate, Outlet, useLocation } from 'react-router';
import { Button } from '../components/ui/Button';
import { useSession } from '../features/auth/session';

function useGuard() {
  const { data: user, isPending, refetch } = useSession();
  // `undefined` means we do not know yet who the user is.
  const fallback = isPending ? (
    <p role="status" className="p-6 text-center">
      Loading…
    </p>
  ) : user === undefined ? (
    <div className="mx-auto max-w-sm space-y-4 p-6">
      <p role="alert">Cannot reach WellTrack. Check your connection.</p>
      <Button onClick={() => void refetch()}>Try again</Button>
    </div>
  ) : null;
  return { user, fallback };
}

/** Pages that need a signed-in user. This is for comfort only: the backend enforces access. */
export function RequireAuth() {
  const { user, fallback } = useGuard();
  const location = useLocation();
  if (fallback) return fallback;
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

/** Login and register. Once signed in, goes to the page the user first asked for. */
export function GuestOnly() {
  const { user, fallback } = useGuard();
  const location = useLocation();
  if (fallback) return fallback;
  return user ? <Navigate to={location.state?.from ?? '/'} replace /> : <Outlet />;
}
