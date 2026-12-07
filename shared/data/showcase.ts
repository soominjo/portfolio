// How the Featured Projects showcase presents the projects in projects.ts,
// kept apart from the entries so the order can change without moving them.

/** The showcase order the user chose on 2026-11-28 (approved 2026-11-29): one list, 01 to 11, by project id. */
export const SHOWCASE_ORDER: readonly string[] = [
  'flinki',
  'switchboard',
  'cadpractice',
  'commission-monitoring-system',
  'unwnd-cafe',
  'leads-management-system',
  'maneho-ai',
  'flux-fitness-tracker',
  'tms',
  'mythica',
  'reviva',
]

/** Short names for the Next button where a title is long. The titles themselves keep the full names. */
export const NEXT_LABELS: Readonly<Record<string, string>> = {
  'commission-monitoring-system': 'CMS',
  'leads-management-system': 'LMS',
  tms: 'TMS',
  'flux-fitness-tracker': 'Flux',
}
