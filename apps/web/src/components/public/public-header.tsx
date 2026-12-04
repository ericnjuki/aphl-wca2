import * as React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Icons } from "@/components/icons";
import { ModeToggle } from "@/components/mode-toggle";
import { useAuthStore } from "@/store/auth";
import { publicPaths } from "./public-paths";

const inputClass =
  "h-8 w-32 rounded-md border border-input bg-background px-2.5 text-[13px] outline-none focus:ring-1 focus:ring-ring";

// Inline sign-in for md and up. It uses the same auth-store login as the
// /login form: on success the auth gate swaps in the app (and the forced
// password-change dialog, when the server asks for it).
function HeaderSignIn() {
  const { t } = useTranslation("landing");
  const login = useAuthStore((s) => s.login);
  const [user, setUser] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await login(user, password);
    setBusy(false);
    if (error) toast.error(t("signin.failed"), { description: error });
  }

  return (
    <form onSubmit={onSubmit} className="hidden md:flex items-center gap-2">
      <input
        aria-label={t("signin.username")}
        placeholder={t("signin.username")}
        autoComplete="username"
        required
        value={user}
        onChange={(e) => setUser(e.target.value)}
        className={inputClass}
      />
      <input
        type="password"
        aria-label={t("signin.password")}
        placeholder={t("signin.password")}
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={inputClass}
      />
      <Button type="submit" size="sm" disabled={busy}>
        {busy && <Icons.Spinner className="h-4 w-4 animate-spin" />}
        {t("signin.submit")}
      </Button>
    </form>
  );
}

export function PublicHeader() {
  const { t } = useTranslation("landing");
  const navLink = "text-muted-foreground transition-colors hover:text-foreground";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-15 max-w-[1160px] items-center gap-6 px-6">
        <Link to={publicPaths.home} className="flex items-center gap-2.5 font-semibold whitespace-nowrap">
          <span className="grid h-7 w-[34px] place-items-center rounded-[7px] bg-primary text-[11px] tracking-wide text-primary-foreground">
            {t("brand.short")}
          </span>
          <span className="hidden xl:inline">{t("brand.name")}</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-4 text-sm whitespace-nowrap">
          <Link to={{ pathname: publicPaths.home, hash: "#overview" }} className={navLink}>
            {t("nav.overview")}
          </Link>
          <Link to={{ pathname: publicPaths.home, hash: "#capabilities" }} className={navLink}>
            {t("nav.capabilities")}
          </Link>
          <Link to={publicPaths.docs} className={navLink}>
            {t("nav.docs")}
          </Link>
        </nav>

        {/* Theme toggle sits first in the right-hand group so it keeps its place at every width. */}
        <div className="ml-auto flex items-center gap-2">
          <ModeToggle />
          <HeaderSignIn />
          <Button asChild size="sm" className="md:hidden">
            <Link to={publicPaths.login}>{t("signin.submit")}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
