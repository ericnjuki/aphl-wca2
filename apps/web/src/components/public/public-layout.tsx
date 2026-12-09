import { Suspense, useEffect } from "react";
import { Outlet } from "react-router-dom";

import { useAuthStore } from "@/store/auth";
import { PublicShell } from "./public-shell";

/**
 * Route element for the public website (/ and /docs). Shown to everyone,
 * signed in or not; it only checks the session so the landing page can
 * offer "Open the app" instead of "Try the tool".
 */
export function PublicLayout() {
  const checkAuth = useAuthStore((s) => s.checkAuth);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <PublicShell>
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </PublicShell>
  );
}
