import type { Project } from '../../../../shared/types/project'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { finishAt } from './showcaseOrder'

const CENTRE = 0.5

/**
 * What the showcase devices should display for a project at `position` in the
 * showcase. The finish follows the position, so neighbours never share one.
 */
export function toDeviceSlide(project: Project, position: number): DeviceSlide {
  return {
    id: project.id,
    label: project.title,
    devices: project.devices,
    desktopUrl: project.imageUrl ?? null,
    tabletUrl: project.tabletImageUrl ?? null,
    mobileUrl: project.mobileImageUrl ?? null,
    stillUrl: project.devicesImageUrl ?? null,
    finish: finishAt(position),
    desktopFocusX: project.screenFocusX ?? CENTRE,
  }
}
