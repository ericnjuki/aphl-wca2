import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { publicPaths } from "./public-paths";

const CONTACT_EMAIL = "hewan.moges@aphl.org";

export function PublicFooter() {
  const { t } = useTranslation("landing");
  // Logos have transparent backgrounds built for white: give them a white tile in dark mode.
  const logo = "h-11 w-auto object-contain dark:rounded-md dark:bg-white dark:px-2 dark:py-1";

  return (
    <footer className="mt-20 border-t border-border py-10 text-[13px]">
      <div className="mx-auto max-w-[1160px] px-6">
        <div className="flex flex-wrap items-center gap-7">
          <img src={publicPaths.asset("logo-moh.png")} alt={t("footer.logos.moh")} className={logo} />
          <img src={publicPaths.asset("logo-aphl.png")} alt={t("footer.logos.aphl")} className={logo} />
          <img src={publicPaths.asset("logo-cdc.png")} alt={t("footer.logos.cdc")} className={logo} />
        </div>
        <div className="mt-6 grid gap-10 md:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="max-w-[70ch] text-xs text-muted-foreground">{t("footer.ack")}</p>
            <p className="mt-3 text-muted-foreground">
              {t("footer.contact")} ·{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-2 hover:text-foreground">
                {CONTACT_EMAIL}
              </a>
            </p>
          </div>
          <div className="flex gap-5 md:justify-end">
            <Link to={publicPaths.docs} className="hover:underline">
              {t("nav.docs")}
            </Link>
            <Link to={publicPaths.developers} className="hover:underline">
              {t("nav.developers")}
            </Link>
            <a href={publicPaths.overviewPdf} download className="hover:underline">
              {t("nav.overviewPdf")}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
