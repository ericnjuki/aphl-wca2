import { DEFAULT_LABELS, type OrgLabels } from '@/store/config';

/**
 * Replace org-level label tokens in doc markdown with the deployment's names.
 *
 *   {{level1}} / {{level1s}}        singular / plural   ("County" / "Counties")
 *   {{level1_lc}} / {{level1s_lc}}  lower-case forms    ("county" / "counties")
 *   {{level2}} ... likewise for the second level.
 *
 * Unknown tokens are left as-is.
 */
export function fillLabels(markdown: string, labels: OrgLabels = DEFAULT_LABELS): string {
  const values: Record<string, string> = {};
  for (const [key, l] of [['level1', labels.level1], ['level2', labels.level2]] as const) {
    values[key] = l.singular;
    values[`${key}s`] = l.plural;
    values[`${key}_lc`] = l.singular.toLowerCase();
    values[`${key}s_lc`] = l.plural.toLowerCase();
  }
  return markdown.replace(/\{\{(\w+)\}\}/g, (match, name: string) => values[name] ?? match);
}
