import { Navigate } from "react-router-dom";
import { useAuthStore } from "../auth/auth.store";

export default function RoleIndexRedirect() {
  const user = useAuthStore((s) => s.user);

  if (!user) return <Navigate to="/login" replace />;

  if (user.role === "Admin") return <Navigate to="/admin" replace />;

  return <Navigate to="/dashboard" replace />;
}
