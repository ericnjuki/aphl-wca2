// Where things live in the browser.
//
//   siteBase  the public website: landing page, /docs, static files
//   appBase   the application itself, under APP_PATH (default "wca", so /wca/,
//             like OpenLDR's /studio); signed out, it shows the login form in place
//
// siteBase follows VITE_BASE_URL (build-time, default "/"), so a deployment
// under a subpath such as "/lab/" gets "/lab/" and "/lab/wca/". APP_PATH follows
// VITE_APP_PATH (build-time, one path segment, default "wca"): "tool" gives
// "/lab/tool/".

const site = (import.meta.env.VITE_BASE_URL as string | undefined) || "/";

export const siteBase = site.endsWith("/") ? site : `${site}/`;
const appPath = ((import.meta.env.VITE_APP_PATH as string | undefined) ?? "").replace(/^\/+|\/+$/g, "") || "wca";

export const appBase = `${siteBase}${appPath}/`;
