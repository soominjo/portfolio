import { NEXT_LABELS, SHOWCASE_ORDER } from '../../../../shared/data/showcase'
import type { DeviceFinish, Project } from '../../../../shared/types/project'

// Finishes repeat in this order down the showcase, so neighbours never match.
const FINISH_CYCLE: readonly DeviceFinish[] = ['silver', 'black', 'white']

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
