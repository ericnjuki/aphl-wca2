import { appBase } from '@/lib/paths';
import { DEFAULT_LABELS, type OrgLabels } from '@/store/config';

/**
 * Replace tokens in doc markdown with the deployment's names and paths.
 *
 *   {{level1}} / {{level1s}}        singular / plural   ("County" / "Counties")
 *   {{level1_lc}} / {{level1s_lc}}  lower-case forms    ("county" / "counties")
 *   {{level2}} ... likewise for the second level.
 *   {{app}}                         the app's path, no trailing slash ("/wca", or "/lab/tool"),
 *                                   so `{{app}}/reports` matches the deployment
 *
 * Unknown tokens are left as-is.
 */
export function fillLabels(
  markdown: string,
  labels: OrgLabels = DEFAULT_LABELS,
  app: string = appBase.replace(/\/$/, ''),
): string {
  const values: Record<string, string> = { app };
  for (const [key, l] of [['level1', labels.level1], ['level2', labels.level2]] as const) {
    values[key] = l.singular;
    values[`${key}s`] = l.plural;
    values[`${key}_lc`] = l.singular.toLowerCase();
    values[`${key}s_lc`] = l.plural.toLowerCase();
  }
  return markdown.replace(/\{\{(\w+)\}\}/g, (match, name: string) => values[name] ?? match);
}
