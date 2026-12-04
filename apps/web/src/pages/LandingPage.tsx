import { Suspense, lazy, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { UserAuthPage } from '@/components/authentication/user-auth-page';
import { ChangePasswordDialog } from '@/components/authentication/change-password-dialog';
import MainPage from '@/pages/MainPage';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { PublicShell } from '@/components/public/public-shell';
import { isPublicHome, isPublicPath } from '@/components/public/public-paths';

const PublicHomePage = lazy(() => import('@/pages/PublicHomePage'));

function LandingPage() {
  const { isLoading, isAuthenticated, requirePasswordChange, checkAuth } = useAuthStore();
  const { pathname } = useLocation();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Signed out: / and /docs are public (landing page, docs); any other app
  // path still shows the login form in place, as before.
  if (!isLoading && !isAuthenticated && isPublicPath(pathname)) {
    const isHome = isPublicHome(pathname);
    return (
      <PublicShell>
        <Suspense fallback={null}>{isHome ? <PublicHomePage /> : <Outlet />}</Suspense>
      </PublicShell>
    );
  }

  return (
    <div className={cn('flex flex-col min-h-[calc(100vh)] max-h-[calc(100vh)] w-full')}>
      {isLoading ? (
        <div className="flex justify-center w-full min-h-[calc(100vh)] max-h-[calc(100vh)] flex-col">
          <div className="flex w-full h-full items-center justify-center flex-col">
            <div className="flex h-4 w-4">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-spin"
              >
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
            </div>
            <div className="flex mt-4">Loading</div>
          </div>
        </div>
      ) : isAuthenticated ? (
        <>
          <MainPage />
          <ChangePasswordDialog open={requirePasswordChange} />
        </>
      ) : (
        <UserAuthPage />
      )}
    </div>
  );
}

export default LandingPage;
