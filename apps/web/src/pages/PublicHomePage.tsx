import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Check,
  CheckSquare,
  Copy,
  Download,
  ExternalLink,
  // Globe, (Multilingual card hidden)
  LayoutGrid,
  LineChart,
  Lock,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useOrgLabels } from "@/store/config";
import { DEMO, publicPaths } from "@/components/public/public-paths";

// Public landing page for signed-out visitors (plans/2026-12-04-landing-page.md, layout from mockup A).

type ShotKey = "national" | "survey" | "individual" | "reviews";

const SHOTS: Record<ShotKey, { file: string; url: string }> = {
  national: { file: "report-national.png", url: "/reports" },
  survey: { file: "survey.png", url: "/" },
  individual: { file: "report-individual.png", url: "/reports/users/…" },
  reviews: { file: "reviews.png", url: "/reviews" },
};

/** A screenshot in a light browser-window frame. */
function Shot({ shot, alt, bare, className }: { shot: ShotKey; alt: string; bare?: boolean; className?: string }) {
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
      {/* key: a fresh <img> per shot. Changing src on an already-evaluated lazy <img> leaves the old
          picture up and never fetches the new file (gallery tabs showed the wrong shot). */}
      <img key={shot} src={publicPaths.asset(SHOTS[shot].file)} alt={alt} loading="lazy" className="block h-auto w-full" />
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

function CopyField({ label, value }: { label: string; value: string }) {
  const { t } = useTranslation("landing");
  const [copied, setCopied] = React.useState(false);
  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-background px-3 py-1.5">
      <span className="w-20 text-xs text-muted-foreground">{label}</span>
      <code className="flex-1 font-mono text-sm">{value}</code>
      <Button type="button" variant="ghost" size="icon-sm" onClick={copy} aria-label={`${t("cta.try.copy")} ${label}`}>
        {copied ? <Check className="text-primary" /> : <Copy />}
      </Button>
    </div>
  );
}

function TryItPanel() {
  const { t } = useTranslation("landing");
  const [open, setOpen] = React.useState(false);
  return (
    <div>
      <h3 className="text-xl font-semibold">{t("cta.try.title")}</h3>
      <p className="mb-4.5 mt-2 text-muted-foreground">{t("cta.try.body")}</p>
      {!open ? (
        <Button onClick={() => setOpen(true)}>{t("cta.try.reveal")}</Button>
      ) : (
        <div className="grid max-w-sm gap-2">
          <CopyField label={t("cta.try.username")} value={DEMO.username} />
          <CopyField label={t("cta.try.password")} value={DEMO.password} />
          <Button asChild className="mt-2 w-fit">
            <a href={DEMO.url} target="_blank" rel="noopener noreferrer">
              {t("cta.try.open")} <ExternalLink />
            </a>
          </Button>
        </div>
      )}
    </div>
  );
}

export default function PublicHomePage() {
  const { t } = useTranslation("landing");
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
              <Button asChild size="lg">
                <Link to={publicPaths.docs}>
                  {t("hero.readDocs")} <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href={publicPaths.overviewPdf} download>
                  <Download /> {t("hero.downloadPdf")}
                </a>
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
              ["117", t("stats.competencies")],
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

      {/* Closing CTA band */}
      <section className={cn(wrap, "mt-24")}>
        <div className="grid gap-8 rounded-2xl border border-border bg-card p-10 md:grid-cols-2">
          <TryItPanel />
          <div>
            <h3 className="text-xl font-semibold">{t("cta.setup.title")}</h3>
            <p className="mb-4.5 mt-2 text-muted-foreground">{t("cta.setup.body")}</p>
            <div className="flex flex-wrap gap-2.5">
              <Button asChild variant="secondary">
                <Link to={publicPaths.docs}>{t("hero.readDocs")}</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to={publicPaths.developers}>{t("nav.developers")}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
