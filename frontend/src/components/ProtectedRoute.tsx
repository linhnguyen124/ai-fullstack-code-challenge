import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks";
import type { ProtectedRouteProps } from "../types";

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
