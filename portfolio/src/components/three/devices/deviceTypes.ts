import type { DeviceFinish, DevicePair } from '../../../../../shared/types/project'

/** The four devices the showcase can stand a project on. */
export type DeviceKind = 'laptop' | 'pc' | 'tablet' | 'phone'

/** How a slide's screens turned out once each has its picture. */
export interface ScreenReport {
  /** Screenshots that failed to load, whose screens fell back to the placeholder. */
  readonly failedUrls: readonly string[]
}

/**
 * What the showcase devices display for one project. Kept free of three.js
 * imports so the page can build slides without pulling three into its chunk.
 */
export interface DeviceSlide {
  readonly id: string
  /** Project title, used for the placeholder screen and alt text. */
  readonly label: string
  readonly devices: DevicePair
  /** Shown on the laptop and PC, and cropped to 4:3 for a tablet without its own shot. */
  readonly desktopUrl: string | null
  readonly tabletUrl: string | null
  readonly mobileUrl: string | null
  /** A still image of the pair, for when WebGL can't run. */
  readonly stillUrl: string | null
  readonly finish: DeviceFinish
  /** Which part of a too-wide desktop screenshot to keep: 0 left, 0.5 centre, 1 right. */
  readonly desktopFocusX: number
  /** Mirror the pair, companion on the left, for zigzag rows with the devices on the left. Absent means not mirrored. */
  readonly mirrored?: boolean
}
