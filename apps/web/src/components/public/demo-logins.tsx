import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";

import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// Demo logins shown on the login page. They come from the API
// (GET /auth/demo-logins), which lists them only when the server is set up for
// a demo: DEMO_ADMIN_USERNAME/DEMO_ADMIN_PASSWORD for the shared admin, and
// DEMO_DATA=seed for the staff and monitor logins. Every other install gets
// an empty list and a normal login page.

export interface DemoLogin {
  role: string;
  username: string;
  password: string;
}

/** The logins from the API response, ignoring anything malformed. */
export function toDemoLogins(data: unknown): DemoLogin[] {
  const list = (data as { logins?: unknown } | null)?.logins;
  if (!Array.isArray(list)) return [];
  return list.filter(
    (l): l is DemoLogin =>
      !!l && typeof l.role === "string" && typeof l.username === "string" && typeof l.password === "string",
  );
}

function useDemoLogins(): DemoLogin[] {
  const { data = [] } = useQuery({
    queryKey: ["demo-logins"],
    queryFn: async () => toDemoLogins((await api.get<unknown>("/auth/demo-logins")).data),
    staleTime: Infinity,
  });
  return data;
}

function LoginList({ logins, onUse }: { logins: DemoLogin[]; onUse?: (login: DemoLogin) => void }) {
  const { t } = useTranslation("landing");
  return (
    <ul className="grid gap-3">
      {logins.map((l) => (
        <li key={l.username} className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">{t(`demo.roles.${l.role}`, { defaultValue: l.role })}</div>
            <div className="truncate font-mono text-sm">
              {l.username} / {l.password}
            </div>
          </div>
          {onUse && (
            <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => onUse(l)}>
              {t("demo.use")}
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * variant "card": a frosted card, for the left-hand panel on large screens.
 * variant "compact": a closed "Demo logins" section under the form, for phones.
 * onUse fills the login form with that account.
 */
export function DemoLogins({
  variant,
  onUse,
  className,
}: {
  variant: "card" | "compact";
  onUse?: (login: DemoLogin) => void;
  className?: string;
}) {
  const { t } = useTranslation("landing");
  const logins = useDemoLogins();
  if (logins.length === 0) return null;

  if (variant === "compact") {
    return (
      <details className={cn("group rounded-lg border border-border text-sm", className)}>
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2.5 text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
          {t("demo.title")}
          <ChevronDown className="h-4 w-4 transition-transform [details[open]_&]:rotate-180" />
        </summary>
        <div className="border-t border-border px-4 py-3">
          <p className="mb-3 text-xs text-muted-foreground">{t("demo.body")}</p>
          <LoginList logins={logins} onUse={onUse} />
        </div>
      </details>
    );
  }

  return (
    <section
      aria-labelledby="demo-logins-title"
      className={cn(
        "w-full max-w-sm rounded-2xl border border-border/60 bg-background/70 p-6 shadow-xl backdrop-blur-md",
        className,
      )}
    >
      <h2 id="demo-logins-title" className="text-base font-semibold">{t("demo.title")}</h2>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">{t("demo.body")}</p>
      <LoginList logins={logins} onUse={onUse} />
    </section>
  );
}
