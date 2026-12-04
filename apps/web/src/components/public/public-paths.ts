// Paths used by the public (signed-out) pages. BASE follows the router's base
// (VITE_BASE_URL, e.g. "/wca/"), so links work under a subpath.

const BASE = import.meta.env.VITE_BASE_URL || "/";

export const publicPaths = {
  home: BASE,
  docs: `${BASE}docs`,
  developers: `${BASE}docs?section=developers`,
  login: `${BASE}login`,
  // Not under /docs/: nginx's `try_files $uri/` would match a docs/ folder on a /docs refresh.
  overviewPdf: `${BASE}files/wca-overview.pdf`,
  asset: (file: string) => `${BASE}landing/${file}`,
};

/** Signed-out visitors see these paths in the public shell; anything else shows the login page. */
export function isPublicPath(pathname: string): boolean {
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return p === BASE || p === `${BASE}docs/`;
}

/** The landing page itself (the base path, with or without its trailing slash). */
export function isPublicHome(pathname: string): boolean {
  return (pathname.endsWith("/") ? pathname : `${pathname}/`) === BASE;
}

/** Sandbox account shown by the landing page's "Try it" button. Placeholders until the real one is supplied. */
export const DEMO = {
  url: "https://labworkforce.online/",
  username: "labuser",
  password: "labpw",
};
