import { useTranslation } from "react-i18next";

import logoImage from "@/assets/OpenODRv2Logo.png";
import { cn } from "@/lib/utils";

/**
 * The product's short name with its logo ("WCA"), optionally with the full
 * name ("Workforce Competency Assessment") underneath. Used on the website
 * header and the login form so both say which product you are in.
 */
export function BrandMark({
  tagline,
  className,
  nameClassName,
}: {
  tagline?: boolean;
  className?: string;
  nameClassName?: string;
}) {
  const { t } = useTranslation(["common", "landing"]);

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <div className="flex items-center gap-2.5">
        {/* The logo file is a wide sprite: show only its left-hand mark, as the sidebar does. */}
        <div className="w-5.5 shrink-0 overflow-hidden">
          <img src={logoImage} alt="" className="logo h-6 object-cover object-left" />
        </div>
        <span className={cn("font-semibold whitespace-nowrap", nameClassName)}>{t("common:app.short")}</span>
      </div>
      {tagline && <p className="mt-1 text-sm text-muted-foreground">{t("common:app.name")}</p>}
    </div>
  );
}
