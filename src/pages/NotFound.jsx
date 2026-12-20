import { Link, Navigate } from "react-router-dom";
import { useUser } from "../context/UserContext";

export default function NotFound() {
  const { user, loading } = useUser();
  if (!loading && !user) return <Navigate to="/" replace />;
  return (
    <div className="state-screen">
      <p className="state-code">404</p>
      <h1>This page does not exist</h1>
      <p>The address may be mistyped, or the page was moved. Press <span className="kbd">Ctrl</span> <span className="kbd">K</span> to search for what you need.</p>
      <div className="state-actions">
        <Link to="/dashboard" className="ops-button ops-button-md ops-button-primary" style={{ textDecoration: "none" }}>Back to dashboard</Link>
      </div>
    </div>
  );
}
