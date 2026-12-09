import { StrictMode } from "react";
import React from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

import "@/styles/index.css";
// Initialise i18next before any page renders. It used to load only as a side
// effect of the app's sign-in gate, which the public website doesn't go through.
import "@/i18n/config";
import { useAuthStore, onSessionEnd } from "@/store/auth";
import { isFacilityRole } from "@/lib/roles";
import { shouldRetry } from "@/lib/api";
import { useConfigStore } from "@/store/config";
import { Toaster } from "@/components/ui/sonner";
import { PublicLayout } from "@/components/public/public-layout";
import { appBase, siteBase } from "@/lib/paths";

import {
  SQLiteClient,
  SQLiteClientProvider,
} from "@/components/sqlite-client-provider.tsx";

const LandingPage = React.lazy(() => import("@/pages/LandingPage"));
const NotFoundPage = React.lazy(() => import("@/pages/NotFoundPage"));
const ErrorPage = React.lazy(() => import("@/pages/ErrorPage"));
const SurveyPage = React.lazy(() => import("@/pages/SurveyPage"));
const ReportsPage = React.lazy(() => import("@/pages/ReportsPage"));
const MyAssessmentsPage = React.lazy(() => import("@/pages/MyAssessmentsPage"));
const ReviewsPage = React.lazy(() => import("@/pages/ReviewsPage"));
const TestAssessmentsPage = React.lazy(() => import("@/pages/TestAssessmentsPage"));
const AssessmentsPage = React.lazy(() => import("@/pages/AssessmentsPage"));
const UsersPage = React.lazy(() => import("@/pages/UsersPage"));
const SetupPage = React.lazy(() => import("@/pages/SetupPage"));
const DocsPage = React.lazy(() => import("@/pages/DocsPage"));
const PublicHomePage = React.lazy(() => import("@/pages/PublicHomePage"));

useConfigStore.getState().loadConfig();

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } });
onSessionEnd(() => queryClient.clear());
const sqliteClient = new SQLiteClient();

// The public website (landing page, docs, login) lives at siteBase ("/");
// the app lives under appBase ("/wca/"). See src/lib/paths.ts.
const baseUrl = appBase;

// Only facility roles take assessments; everyone else's home is Reports.
function HomeRoute() {
  const role = useAuthStore((s) => s.user?.role);
  return role && !isFacilityRole(role) ? <Navigate to={`${baseUrl}reports`} replace /> : <SurveyPage />;
}

// App pages used to sit at the site root (/reports, /users, ...). Send old
// links and bookmarks to the same page under /wca/, keeping query and hash.
const LEGACY_APP_PATHS = ["reports", "my-assessments", "reviews", "assessments", "test-assessments", "users", "setup"];

function LegacyAppRedirect() {
  const { pathname, search, hash } = useLocation();
  return <Navigate to={`${appBase}${pathname.slice(siteBase.length)}${search}${hash}`} replace />;
}

const router = createBrowserRouter([
  {
    path: siteBase,
    element: <PublicLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <PublicHomePage /> },
      { path: `${siteBase}docs`, element: <DocsPage variant="public" /> },
    ],
  },
  // Signing in happens at /wca/ itself (the login form shows there when signed
  // out), so the address is the same before and after. /login stays as a redirect.
  { path: `${siteBase}login`, element: <Navigate to={appBase} replace /> },
  ...LEGACY_APP_PATHS.flatMap((p) => [
    { path: `${siteBase}${p}`, element: <LegacyAppRedirect /> },
    { path: `${siteBase}${p}/*`, element: <LegacyAppRedirect /> },
  ]),
  {
    path: baseUrl,
    element: <LandingPage />,
    errorElement: <ErrorPage />,
    children: [
      { path: baseUrl, element: <HomeRoute />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}reports`, element: <ReportsPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}reports/regions/:regionId`,         element: <ReportsPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}reports/districts/:districtId`,     element: <ReportsPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}reports/facilities/:facilityId`,    element: <ReportsPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}reports/departments/:departmentId`, element: <ReportsPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}reports/users/:userId`,             element: <ReportsPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}my-assessments`, element: <MyAssessmentsPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}reviews`, element: <ReviewsPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}assessments`, element: <AssessmentsPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}users`, element: <UsersPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}setup`, element: <SetupPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}test-assessments`, element: <TestAssessmentsPage />, errorElement: <ErrorPage /> },
      { path: `${baseUrl}docs`, element: <DocsPage />, errorElement: <ErrorPage /> },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SQLiteClientProvider client={sqliteClient}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        {import.meta.env.MODE === "development" && (
          <ReactQueryDevtools initialIsOpen={false} />
        )}
      </QueryClientProvider>
    </SQLiteClientProvider>

    <Toaster
      richColors
      expand={false}
      position="bottom-center"
      className="z-100! pointer-events-auto"
    />
  </StrictMode>,
);
