// Where things live in the browser.
//
//   siteBase  the public website: landing page, /docs, static files
//   appBase   the application itself, under /wca/ (like OpenLDR's /studio);
//             signed out, /wca/... shows the login form in place
//
// siteBase follows VITE_BASE_URL (build-time, default "/"), so a deployment
// under a subpath such as "/lab/" gets "/lab/" and "/lab/wca/".

const site = (import.meta.env.VITE_BASE_URL as string | undefined) || "/";

export const siteBase = site.endsWith("/") ? site : `${site}/`;
export const appBase = `${siteBase}wca/`;
