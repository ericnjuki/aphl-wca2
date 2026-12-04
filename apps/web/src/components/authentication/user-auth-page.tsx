import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { UserAuthForm } from "./user-auth-form";
import { useMultiNamespaceTranslation } from "@/i18n/hooks";
// import { LanguageSwitcher } from "@/components/language-switcher";
import { publicPaths } from "@/components/public/public-paths";

export function UserAuthPage() {
  const { t } = useMultiNamespaceTranslation(["common", "app", "landing"]);

  return (
    <div className="container min-h-[calc(100vh)] max-h-[calc(100vh)] relative w-full h-full flex-col justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0">
      <div className="relative hidden h-full justify-center items-center flex-col bg-muted overflow-hidden p-10 border-r lg:flex">
        {/* NPHL headquarters (Block A); EXIF stripped. */}
        <img
          src={publicPaths.asset("nphl-hq.jpg")}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
      <div className="items-center flex h-full w-full max-w-lg mx-auto flex-col space-y-6 sm:px-8">
        <Link
          to={publicPaths.home}
          className="self-start mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("landing:brand.name")}
        </Link>
        <div className="lg:p-8 flex flex-1 mx-auto w-full flex-col justify-center space-y-6 sm:w-87.5">
          <div className="flex flex-col space-y-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              {t("app:authentication.welcome")}
            </h1>
          </div>
          <UserAuthForm />
        </div>
        {/* Language switcher hidden while the app is English-only (see src/i18n/config.ts).
        <div className="flex min-h-13 max-h-13 w-full items-center justify-center px-2 py-2">
          <LanguageSwitcher />
        </div> */}
      </div>
    </div>
  );
}
