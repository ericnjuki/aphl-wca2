import { Badge } from '@/components/ui/badge';

/** Marks a test org unit or test assessment (plans/archive/2026-12-01-test-org-units.md). */
export function TestBadge() {
  return (
    <Badge
      variant="outline"
      className="whitespace-nowrap border-amber-500/40 bg-amber-500/10 text-[10px] uppercase text-amber-500"
    >
      Test
    </Badge>
  );
}
