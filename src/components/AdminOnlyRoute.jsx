import { Navigate } from "react-router-dom";
import { useUser } from "../context/UserContext";

export default function AdminOnlyRoute({ children, permission, anyOf = [], allOf = [] }) {
  const { user, loading, permissionsLoading, isAdmin, hasPermission, hasAnyPermission } = useUser();

  if (loading) return <div className="flex min-h-[45vh] items-center justify-center text-sm text-slate-500">Loading account...</div>;
  if (!user) return <Navigate to="/" replace />;
  if (permissionsLoading && (permission || anyOf.length || allOf.length)) {
    return <div className="flex min-h-[45vh] items-center justify-center text-sm text-slate-500">Loading access permissions...</div>;
  }

  const admin = typeof isAdmin === "function" && isAdmin();
  const permitted = admin
    || (permission ? hasPermission(permission) : false)
    || (anyOf.length ? hasAnyPermission(anyOf) : false)
    || (allOf.length ? allOf.every((code) => hasPermission(code)) : false);

  if (!permitted) return <Navigate to="/dashboard" replace />;
  return children;
}
