import { useEffect } from "react";
import { Navigate } from "react-router-dom";

import { UserAuthPage } from "@/components/authentication/user-auth-page";
import { publicPaths } from "@/components/public/public-paths";
import { useAuthStore } from "@/store/auth";

/**
 * Standalone /login (the landing header links here below md width). Once
 * signed in it sends the user to /, where the auth gate shows the app and the
 * forced password-change dialog if the server requires it.
 */
export default function LoginPage() {
  const { isLoading, isAuthenticated, checkAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (isAuthenticated) return <Navigate to={publicPaths.home} replace />;
  if (isLoading) return null;
  return <UserAuthPage />;
}
