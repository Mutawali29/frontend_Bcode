import { Navigate, Outlet } from "react-router-dom";
import { useUser } from "../context/UserContext";

/**
 * Protects authenticated workspace routes.
 *
 * UserContext restores the saved session asynchronously on application startup.
 * Do not redirect to the login page while that restoration is still in progress;
 * otherwise a valid saved token can appear to be logged out during a refresh.
 */
export default function PrivateRoutes() {
  const { user, loading } = useUser();

  if (loading) {
    return (
      <main className="boot" role="status" aria-live="polite" aria-label="Restoring your session">
        <img src="/bcode-mark.svg" alt="" width="48" height="48" />
        <span className="boot-line" aria-hidden="true" />
        <p>Restoring your session</p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
