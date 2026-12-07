import { NEXT_LABELS, SHOWCASE_ORDER } from '../../../../shared/data/showcase'
import type { DeviceFinish, Project, ProjectCategory } from '../../../../shared/types/project'

/** Categories in the order the old progress rail grouped them. */
const CATEGORY_ORDER: readonly ProjectCategory[] = ['engineering', 'qa']

const CATEGORY_LABELS: Readonly<Record<ProjectCategory, string>> = {
  engineering: 'Engineering',
  qa: 'QA Engineering',
}

// Finishes repeat in this order down the showcase, so neighbours never match.
const FINISH_CYCLE: readonly DeviceFinish[] = ['silver', 'black', 'white']

/** A run of consecutive showcase projects in one category; `end` is exclusive. */
export interface ShowcaseGroup {
  readonly category: ProjectCategory
  readonly label: string
  readonly start: number
  readonly end: number
}

/**
 * The projects in showcase order: listed ids first, in list order, then any
 * project the list leaves out, in the order given. Returns a new array.
 */
export function orderForShowcase(projects: readonly Project[], order: readonly string[] = SHOWCASE_ORDER): Project[] {
  const rank = (project: Project) => {
    const at = order.indexOf(project.id)
    return at === -1 ? order.length : at
  }
  return [...projects].sort((a, b) => rank(a) - rank(b))
}

/** The device finish for a showcase position: silver, black, white, silver, … */
export function finishAt(position: number): DeviceFinish {
  return FINISH_CYCLE[position % FINISH_CYCLE.length]
}

/** What the Next button calls a project: its short name where it has one, else its title. */
export function nextLabel(project: Pick<Project, 'id' | 'title'>): string {
  return NEXT_LABELS[project.id] ?? project.title
}

/** Where each category's projects start and end in an already ordered list. Retired with the progress rail. */
export function groupShowcase(ordered: readonly Project[]): ShowcaseGroup[] {
  return CATEGORY_ORDER.flatMap((category) => {
    const start = ordered.findIndex((p) => p.category === category)
    if (start === -1) return []
    const count = ordered.filter((p) => p.category === category).length
    return [{ category, label: CATEGORY_LABELS[category], start, end: start + count }]
  })
}
