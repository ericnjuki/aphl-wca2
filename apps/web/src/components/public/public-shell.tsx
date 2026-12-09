import { TooltipProvider } from "@/components/ui/tooltip";
import { PublicHeader } from "./public-header";
import { PublicFooter } from "./public-footer";

/** Header + footer around the pages signed-out visitors can see (landing, docs). */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={0}>
      <div className="public-shell flex min-h-screen flex-col bg-background text-foreground">
        <PublicHeader />
        <main className="flex-1">{children}</main>
        <PublicFooter />
      </div>
    </TooltipProvider>
  );
}
