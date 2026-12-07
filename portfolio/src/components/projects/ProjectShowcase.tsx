import { useMemo, useState } from 'react'
import type { Project } from '../../../../shared/types/project'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import type { Theme } from '../../hooks/useTheme'
import { toDeviceSlide } from './deviceSlides'
import { ProjectDetailsDialog } from './ProjectDetailsDialog'
import { orderForShowcase } from './showcaseOrder'
import { SwipeDeck } from './SwipeDeck'
import { ZigzagList } from './ZigzagList'

/** From 720px (an iPad mini held upright is 744) the zigzag list; below it, the phone deck. */
export const ZIGZAG_QUERY = '(min-width: 45rem)'

interface ProjectShowcaseProps {
  readonly projects: readonly Project[]
  /** Picks each project's backdrop colours. */
  readonly theme?: Theme
}

/**
 * Featured Projects: every project as a zigzag list on desktop and tablet, or
 * one per screen in a swipe deck on phones. Whichever shows, it keeps the
 * project you were on when the window or the device turns, and an open View
 * more dialog stays open.
 */
export function ProjectShowcase({ projects, theme = 'dark' }: ProjectShowcaseProps) {
  const ordered = useMemo(() => orderForShowcase(projects), [projects])
  const zigzag = useMediaQuery(ZIGZAG_QUERY)
  // Zigzag rows with the devices on the left mirror the pair, so the companion stands on the outer edge.
  const slides = useMemo(
    () => ordered.map((project, index) => toDeviceSlide(project, index, { mirrored: zigzag && index % 2 === 1 })),
    [ordered, zigzag],
  )
  const [active, setActive] = useState(0)
  const [details, setDetails] = useState<Project | null>(null)
  const layout = { projects: ordered, slides, theme, startIndex: active, onActiveChange: setActive, onOpenDetails: setDetails }

  return (
    <>
      {zigzag ? <ZigzagList {...layout} /> : <SwipeDeck {...layout} />}
      <ProjectDetailsDialog project={details} onClose={() => setDetails(null)} />
    </>
  )
}
