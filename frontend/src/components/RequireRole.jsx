import { Navigate } from "react-router-dom";
import { isAuthenticated, hasRole } from "../services/authenticationService";

export default function RequireRole({ role, children }) {
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  if (!hasRole(role)) return <Navigate to="/" replace />;
  return children;
}
