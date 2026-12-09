import { useTranslation } from "react-i18next";

import { publicPaths } from "./public-paths";

const CONTACT_EMAIL = "globalhealth.informatics@aphl.org";

export function PublicFooter() {
  const { t } = useTranslation("landing");
  // The logo has a transparent background built for white: give it a white tile in dark mode.
  const logo = "h-11 w-auto object-contain dark:rounded-md dark:bg-white dark:px-2 dark:py-1";

  return (
    <footer className="mt-20 border-t border-border py-8 text-[13px]">
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-x-10 gap-y-5 px-6">
        {/* Who runs it and how to reach them. */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <img src={publicPaths.asset("logo-aphl.png")} alt={t("footer.logos.aphl")} className={logo} />
          <p className="text-muted-foreground">
            {t("footer.contact")}
            <br />
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-foreground underline-offset-2 hover:underline">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
