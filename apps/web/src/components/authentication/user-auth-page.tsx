import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { UserAuthForm, type AuthPrefill } from "./user-auth-form";
import { Squares } from "@/components/squares-background";
import { useMultiNamespaceTranslation } from "@/i18n/hooks";
// import { LanguageSwitcher } from "@/components/language-switcher";
import { publicPaths } from "@/components/public/public-paths";
import { DemoLogins, type DemoLogin } from "@/components/public/demo-logins";

export function UserAuthPage() {
  const { t } = useMultiNamespaceTranslation(["common", "app", "landing"]);
  // "Use" on a demo login fills the form; a new object each time so it can refill.
  const [prefill, setPrefill] = useState<AuthPrefill | null>(null);
  const useLogin = (l: DemoLogin) => setPrefill({ login: l.username, password: l.password });

  return (
    // The page scrolls itself (the body does not), so a short window never cuts the form off.
    // The scroller is full width so its scrollbar sits at the window edge.
    <div className="h-screen w-full overflow-y-auto">
    <div className="relative min-h-screen w-full lg:grid lg:grid-cols-2">
      {/* Stays in view while the form side scrolls. */}
      <div className="relative hidden flex-col items-center justify-center overflow-hidden border-r bg-muted p-10 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="absolute w-full h-full  top-0 left-0  bg-white">
          <Squares
            direction="diagonal"
            speed={0.5}
            squareSize={40}
            borderColor="#333"
            hoverFillColor="#222"
          />
        </div>
        {/* Large screens: demo logins on a frosted card over the squares, away from the form. */}
        <DemoLogins variant="card" onUse={useLogin} className="relative z-10" />
      </div>
      <div className="mx-auto flex min-h-screen w-full max-w-lg flex-col px-6 py-10 sm:px-8">
        {/* my-auto centres the form when there is room and lets it scroll when there is not. */}
        <div className="mx-auto my-auto flex w-full flex-col space-y-6 sm:w-87.5">
          {/* Says which product you are signing in to. */}
          <div className="flex flex-col space-y-2 text-center">
            <p className="text-balance text-3xl font-bold tracking-tight">{t("common:app.name")}</p>
            <h1 className="text-lg text-muted-foreground">{t("app:authentication.welcome")}</h1>
          </div>
          <UserAuthForm prefill={prefill} />
          {/* Phones and tablets: a closed "Demo logins" section under the button. */}
          <DemoLogins variant="compact" onUse={useLogin} className="lg:hidden" />
          {/* Quiet way back to the public website, centred in the form column. */}
          <Link
            to={publicPaths.home}
            className="mx-auto inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("landing:backToWebsite")}
          </Link>
        </div>
        {/* Language switcher hidden while the app is English-only (see src/i18n/config.ts).
        <div className="flex min-h-13 max-h-13 w-full items-center justify-center px-2 py-2">
          <LanguageSwitcher />
        </div> */}
      </div>
    </div>
    </div>
  );
}
