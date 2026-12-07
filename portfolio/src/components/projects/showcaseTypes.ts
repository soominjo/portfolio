import type { Project } from '../../../../shared/types/project'
import type { Theme } from '../../hooks/useTheme'
import type { DeviceSlide } from '../three/devices/deviceTypes'

/** What both showcase layouts, the zigzag list and the swipe deck, are given. */
export interface ShowcaseLayoutProps {
  /** In showcase order. */
  readonly projects: readonly Project[]
  /** One per project, in the same order. */
  readonly slides: readonly DeviceSlide[]
  readonly theme: Theme
  /** The project to start on, so switching layouts keeps your place. */
  readonly startIndex: number
  /** Reports the project on screen as it changes. */
  readonly onActiveChange: (index: number) => void
  readonly onOpenDetails: (project: Project) => void
}
