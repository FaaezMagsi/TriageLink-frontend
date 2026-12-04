import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ROUTES } from '@/app/routes'
import { isSignedIn } from '@/lib/session'

/** Sends visitors who have not signed in to the sign-in page, remembering where they wanted to go. */
export function RequireAuth() {
  const location = useLocation()
  if (!isSignedIn()) return <Navigate to={ROUTES.login.path} replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}
