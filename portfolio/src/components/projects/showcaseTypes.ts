import type { Project } from '../../../../shared/types/project'
import type { Theme } from '../../hooks/useTheme'
import type { DeviceSlide } from '../three/devices/deviceTypes'

/** What the showcase's list is given. */
export interface ShowcaseLayoutProps {
  /** In showcase order. */
  readonly projects: readonly Project[]
  /** One per project, in the same order. */
  readonly slides: readonly DeviceSlide[]
  readonly theme: Theme
  readonly onOpenDetails: (project: Project) => void
}
