import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckSquare,
  Download,
  // Globe, (Multilingual card hidden)
  LayoutGrid,
  LineChart,
  Lock,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { publicPaths } from "@/components/public/public-paths";
import { useAuthStore } from "@/store/auth";
import { getCurrentTheme } from "@/lib/theme";
import { appBase } from "@/lib/paths";
import { useOrgLabels } from "@/store/config";

// Public landing page for signed-out visitors (plans/archive/2026-12-04-landing-page.md, layout from mockup A).

type ShotKey = "national" | "survey" | "individual" | "reviews";

const SHOTS: Record<ShotKey, { file: string; url: string }> = {
  national: { file: "report-national.png", url: `${appBase}reports` },
  survey: { file: "survey.png", url: appBase },
  individual: { file: "report-individual.png", url: `${appBase}reports/users/…` },
  reviews: { file: "reviews.png", url: `${appBase}reviews` },
};

/** "light" or "dark", following the html class that the theme toggle sets. */
function useTheme(): "light" | "dark" {
  const [theme, setTheme] = React.useState(getCurrentTheme);
  React.useEffect(() => {
    const observer = new MutationObserver(() => setTheme(getCurrentTheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

/**
 * A screenshot in a browser-window frame. Each one has a light and a dark file
 * (name.png, name-dark.png; made by scripts/landing-shots.mjs), picked to match the theme.
 */
function Shot({ shot, alt, bare, className }: { shot: ShotKey; alt: string; bare?: boolean; className?: string }) {
  const theme = useTheme();
  const file = theme === "dark" ? SHOTS[shot].file.replace(/\.png$/, "-dark.png") : SHOTS[shot].file;
  return (
    <div className={cn("overflow-hidden rounded-xl border border-border bg-background shadow-[0_20px_50px_-20px_rgba(0,0,0,0.25)]", className)}>
      {!bare && (
        <div className="flex h-7.5 items-center gap-1.5 border-b border-border bg-card px-3">
          <i className="inline-block size-2.25 rounded-full bg-border" />
          <i className="inline-block size-2.25 rounded-full bg-border" />
          <i className="inline-block size-2.25 rounded-full bg-border" />
          <span className="ml-2.5 text-[11px] text-muted-foreground">{SHOTS[shot].url}</span>
        </div>
      )}
      {/* key: a fresh <img> per file. Changing src on an already-evaluated lazy <img> leaves the old
          picture up and never fetches the new file (gallery tabs showed the wrong shot). */}
      {/* width/height: every shot is 2160×1350. They reserve the box before the file loads, so
          in-page links below a shot don't land short on a cold cache. */}
      <img key={file} src={publicPaths.asset(file)} alt={alt} width={2160} height={1350} loading="lazy" className="block h-auto w-full" />
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="text-xs font-semibold uppercase tracking-[0.06em] text-primary">{children}</div>;
}

function SectionHead({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-9 max-w-[640px]">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-2 text-[28px] font-semibold tracking-tight">{title}</h2>
      {children && <p className="mt-2.5 text-base text-muted-foreground">{children}</p>}
    </div>
  );
}

function IconTile({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-3.5 grid size-[34px] place-items-center rounded-lg bg-primary/12 text-primary [&_svg]:size-[18px]">
      {children}
    </div>
  );
}

const card = "rounded-xl border border-border bg-card p-5.5";
const wrap = "mx-auto max-w-[1160px] px-6";

export default function PublicHomePage() {
  const { t } = useTranslation("landing");
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { hash } = useLocation();
  const { region, district } = useOrgLabels();
  const lv = {
    level1_lc: region.lower,
    level1s_lc: region.lowerMany,
    level2_lc: district.lower,
    level2s_lc: district.lowerMany,
  };
  const [gallery, setGallery] = React.useState<ShotKey>("survey");

  // Header links point at /#overview etc.: scroll there after navigation.
  React.useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }, [hash]);

  const steps = ["setup", "assess", "review", "gaps"] as const;
  const scope = ["general", "crosscutting", "specialized"] as const;
  const objectives = t("objectives.items", { returnObjects: true }) as string[];

  return (
    <div className="text-[15px] leading-[1.55]">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            opacity: 0.5,
            maskImage: "radial-gradient(ellipse 90% 70% at 50% 0%, #000 30%, transparent 100%)",
            WebkitMaskImage: "radial-gradient(ellipse 90% 70% at 50% 0%, #000 30%, transparent 100%)",
          }}
        />
        <div className={cn(wrap, "relative grid items-center gap-12 pb-16 pt-18 lg:grid-cols-[0.9fr_1.25fr]")}>
          <div>
            <Eyebrow>{t("hero.eyebrow")}</Eyebrow>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.08] tracking-tight md:text-[46px]">{t("hero.title")}</h1>
            <p className="mt-4.5 max-w-[46ch] text-[17px] text-muted-foreground">{t("hero.lede")}</p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              {/* Same pair as the OpenLDR site: into the tool, and the docs. */}
              <Button asChild size="lg">
                <Link to={publicPaths.app}>
                  {isAuthenticated ? t("openApp") : t("hero.tryOnline")} <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={publicPaths.docs}>
                  <BookOpen /> {t("hero.readDocs")}
                </Link>
              </Button>
            </div>
          </div>
          <Shot shot="national" alt={t("shots.national")} />
        </div>
      </div>

      {/* Numbers strip */}
      <div className="border-y border-border">
        <div className={cn(wrap, "grid grid-cols-3")}>
          {(
            [
              ["15", t("stats.domains")],
              ["122", t("stats.competencies")],
              ["511", t("stats.subCompetencies")],
              // Languages hidden while the app is English-only (see src/i18n/config.ts).
              // ["3", t("stats.languages")],
            ] as const
          ).map(([n, label], i) => (
            <div key={label} className={cn("py-6.5", i > 0 && "md:border-l md:border-border md:pl-6")}>
              <b className="block text-[30px] font-semibold">{n}</b>
              <span className="text-[13px] text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* About + how it works */}
      <section id="overview" className={cn(wrap, "scroll-mt-20 pt-22")}>
        <SectionHead eyebrow={t("about.eyebrow")} title={t("about.title")}>
          {t("about.body", lv)}
        </SectionHead>
        <ol className="grid gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          {steps.map((s, i) => (
            <li
              key={s}
              className="relative pr-6 lg:after:absolute lg:after:left-[30px] lg:after:right-0 lg:after:top-[15px] lg:after:h-px lg:after:bg-border lg:last:after:hidden"
            >
              <span className="relative z-10 mb-3.5 grid size-7.5 place-items-center rounded-full border border-primary bg-background text-[13px] text-primary">
                {i + 1}
              </span>
              <h3 className="text-base font-semibold">{t(`steps.${s}.title`)}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{t(`steps.${s}.body`, lv)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Capabilities */}
      <section id="capabilities" className={cn(wrap, "scroll-mt-20 pt-22")}>
        <SectionHead eyebrow={t("capabilities.eyebrow")} title={t("capabilities.title")} />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className={cn(card, "grid items-center gap-5 md:col-span-2 md:grid-cols-[1fr_1.2fr]")}>
            <div>
              <IconTile><LineChart /></IconTile>
              <h3 className="text-base font-semibold">{t("capabilities.reports.title")}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{t("capabilities.reports.body", lv)}</p>
            </div>
            <Shot shot="individual" alt={t("shots.individual")} bare />
          </div>
          {(
            [
              ["framework", <LayoutGrid key="i" />],
              ["roles", <Lock key="i" />],
              ["review", <CheckSquare key="i" />],
              ["exports", <Download key="i" />],
            ] as const
          ).map(([k, icon]) => (
            <div key={k} className={card}>
              <IconTile>{icon}</IconTile>
              <h3 className="text-base font-semibold">{t(`capabilities.${k}.title`)}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{t(`capabilities.${k}.body`)}</p>
            </div>
          ))}
          {/* Multilingual card hidden while the app is English-only (see src/i18n/config.ts).
          <div className={cn(card, "flex items-center gap-4.5 md:col-span-2 lg:col-span-3")}>
            <IconTile><Globe /></IconTile>
            <div>
              <h3 className="text-base font-semibold">{t("capabilities.languages.title")}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{t("capabilities.languages.body")}</p>
            </div>
          </div> */}
        </div>
      </section>

      {/* Assessment scope */}
      <section className={cn(wrap, "pt-22")}>
        <SectionHead eyebrow={t("scope.eyebrow")} title={t("scope.title")} />
        <div className="grid gap-4 md:grid-cols-3">
          {scope.map((k) => (
            <div key={k} className={card}>
              <h3 className="mb-1 text-base font-semibold">{t(`scope.${k}.title`)}</h3>
              <p className="mb-3.5 text-[13px] text-muted-foreground">{t(`scope.${k}.note`)}</p>
              {(t(`scope.${k}.domains`, { returnObjects: true }) as string[]).map((d) => (
                <span
                  key={d}
                  className="mb-1.5 mr-1.5 inline-block rounded-full border border-border bg-background px-2.5 py-1 text-[13px]"
                >
                  {d}
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Objectives + screenshot gallery */}
      <section className={cn(wrap, "pt-22")}>
        <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <Eyebrow>{t("objectives.eyebrow")}</Eyebrow>
            <h2 className="mt-2 text-[28px] font-semibold tracking-tight">{t("objectives.title")}</h2>
            <ul className="mt-5">
              {objectives.map((o) => (
                <li key={o} className="flex gap-3 border-b border-border py-2.5">
                  <span className="mt-1 grid size-4 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  {o}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="mb-3.5 flex flex-wrap gap-1.5" role="tablist">
              {(["survey", "individual", "reviews"] as const).map((k) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={gallery === k}
                  onClick={() => setGallery(k)}
                  className={cn(
                    "rounded-md border border-border px-3 py-1.5 text-[13px] transition-colors",
                    gallery === k ? "bg-muted text-foreground" : "bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(`shots.${k}`)}
                </button>
              ))}
            </div>
            <Shot shot={gallery} alt={t(`shots.${gallery}`)} />
          </div>
        </div>
      </section>

    </div>
  );
}
