import { useMemo, useState } from 'react'
import type { Project } from '../../../../shared/types/project'
import type { Theme } from '../../hooks/useTheme'
import { toDeviceSlide } from './deviceSlides'
import { ProjectDetailsDialog } from './ProjectDetailsDialog'
import { orderForShowcase } from './showcaseOrder'
import { ZigzagList } from './ZigzagList'

interface ProjectShowcaseProps {
  readonly projects: readonly Project[]
  /** Picks each project's backdrop colours. */
  readonly theme?: Theme
}

/**
 * Featured Projects: every project in one list at every width, in showcase
 * order, with the "View more" dialog they share.
 */
export function ProjectShowcase({ projects, theme = 'dark' }: ProjectShowcaseProps) {
  const ordered = useMemo(() => orderForShowcase(projects), [projects])
  // Every second row mirrors the pair, so on rows with the devices on the left the companion stands on the outer edge.
  const slides = useMemo(() => ordered.map((project, index) => toDeviceSlide(project, index, { mirrored: index % 2 === 1 })), [ordered])
  const [details, setDetails] = useState<Project | null>(null)

  return (
    <>
      <ZigzagList projects={ordered} slides={slides} theme={theme} onOpenDetails={setDetails} />
      <ProjectDetailsDialog project={details} onClose={() => setDetails(null)} />
    </>
  )
}
