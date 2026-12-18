import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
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
  const wrapperRef = useRef<HTMLDivElement>(null)
  const onScreen = useRef(false)
  const shownZigzag = useRef(zigzag)

  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper || typeof IntersectionObserver !== 'function') return undefined
    const observer = new IntersectionObserver((entries) => {
      const latest = entries[entries.length - 1]
      if (latest) onScreen.current = latest.isIntersecting
    })
    observer.observe(wrapper)
    return () => observer.disconnect()
  }, [])

  // The list is many screens tall and the deck one: turning a phone upright
  // would leave the page in the sections below, so bring the deck into view.
  // (The list brings your row into view itself when it takes over.)
  useLayoutEffect(() => {
    if (shownZigzag.current === zigzag) return
    shownZigzag.current = zigzag
    if (!zigzag && onScreen.current) wrapperRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [zigzag])

  return (
    <>
      <div ref={wrapperRef} id="project-showcase">
        {zigzag ? <ZigzagList {...layout} /> : <SwipeDeck {...layout} />}
      </div>
      <ProjectDetailsDialog project={details} onClose={() => setDetails(null)} />
    </>
  )
}
