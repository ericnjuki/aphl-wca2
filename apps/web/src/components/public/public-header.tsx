import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { ModeToggle } from "@/components/mode-toggle";
import { BrandMark } from "@/components/brand-mark";
import { useAuthStore } from "@/store/auth";
import { publicPaths } from "./public-paths";

const GITHUB_URL = "https://github.com/APHL-Global-Health/workforce-competency";

/** Website header, laid out like OpenLDR's: brand on the left; Docs, Login (or Open the app), GitHub and theme on the right. */
/** The GitHub mark (round Octocat). fill=currentColor, so it follows the light/dark text colour. */
function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className={className}>
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
    </svg>
  );
}

export function PublicHeader() {
  const { t } = useTranslation("landing");
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const navLink = "text-muted-foreground transition-colors hover:text-foreground";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-15 max-w-[1160px] items-center gap-6 px-6">
        <Link to={publicPaths.home} aria-label={t("brand.name")}>
          <BrandMark />
        </Link>

        <nav className="ml-auto flex items-center gap-5 text-sm whitespace-nowrap">
          <Link to={publicPaths.docs} className={navLink}>
            {t("nav.docs")}
          </Link>
          {/* appBase shows the login form when signed out and the app when signed in. */}
          <Link to={publicPaths.app} className={navLink}>
            {isAuthenticated ? t("openApp") : t("nav.tool")}
          </Link>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            aria-label={t("nav.github")}
            title={t("nav.github")}
            className={navLink}
          >
            <GitHubMark className="h-5 w-5" />
          </a>
          {/* Bare icon, like the links: undo the outline button's border and fills (dark: ones too). */}
          <ModeToggle className="mr-0 border-0 bg-transparent shadow-none text-muted-foreground hover:bg-transparent hover:text-foreground dark:border-0 dark:bg-transparent dark:hover:bg-transparent" />
        </nav>
      </div>
    </header>
  );
}
