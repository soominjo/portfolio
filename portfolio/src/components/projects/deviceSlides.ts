import type { Project } from '../../../../shared/types/project'
import { stillPath } from '../../stills/stillSpec'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { finishAt } from './showcaseOrder'

const CENTRE = 0.5

interface SlideOptions {
  /** Mirror the pair (companion on the left), for zigzag rows with the devices on the left. */
  readonly mirrored?: boolean
}

/**
 * What the showcase devices should display for a project at `position` in the
 * showcase. The finish follows the position, so neighbours never share one; a
 * mirrored slide points at the project's mirrored still.
 */
export function toDeviceSlide(project: Project, position: number, { mirrored = false }: SlideOptions = {}): DeviceSlide {
  const still = project.devicesImageUrl ?? null
  return {
    id: project.id,
    label: project.title,
    devices: project.devices,
    desktopUrl: project.imageUrl ?? null,
    tabletUrl: project.tabletImageUrl ?? null,
    mobileUrl: project.mobileImageUrl ?? null,
    stillUrl: still && mirrored ? stillPath(project.id, true) : still,
    finish: finishAt(position),
    desktopFocusX: project.screenFocusX ?? CENTRE,
    mirrored,
  }
}
