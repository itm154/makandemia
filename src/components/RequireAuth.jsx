import { useAuth } from "../context/AuthContext";
import { NotFound } from "../pages/_404";

export function RequireAuth({
  role: requiredRole,
  fallback = <NotFound />,
  loadingFallback = null,
  children,
}) {
  const { user, role, loading } = useAuth();

  if (loading) return loadingFallback;
  if (!user) return fallback;
  if (requiredRole && role !== requiredRole) return fallback;

  return typeof children === "function" ? children({ user, role }) : children;
}
