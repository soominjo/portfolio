export type ProjectCategory = 'engineering' | 'qa'

/**
 * Who a project was built for: an employer's own internal system, an external
 * project an employer built for its client or the public, a personal side
 * project, or freelance work for the developer's own client.
 */
export type ProjectType = 'internal' | 'external' | 'personal' | 'client'

/** Colour of the devices a project is shown on in the showcase. */
export type DeviceFinish = 'silver' | 'black' | 'white'

/** The two devices a project is shown on: the main one first, then the one beside it. */
export type DevicePair = 'laptop+phone' | 'laptop+tablet' | 'pc+phone' | 'tablet+phone'

export interface Project {
  id: string
  title: string
  /** One sentence shown under the title in the projects showcase. */
  tagline: string
  purpose: string
  techStack: string[]
  role: string
  category: ProjectCategory
  type: ProjectType
  /** The project's public site; the showcase links to it when set. */
  liveUrl?: string
  /** True for client work under confidentiality: no link, no client detail. */
  confidential?: boolean
  /** Desktop screenshot, shown on the showcase laptop and PC. */
  imageUrl?: string
  /**
   * Which part of the desktop screenshot a screen keeps when the shot is wider
   * than the screen (16:10 on the laptop and PC, 4:3 on the tablet): 0 the
   * left edge, 1 the right edge. Defaults to the centre.
   */
  screenFocusX?: number
  /** Tablet screenshot (4:3, landscape). Without one, the tablet shows a crop of `imageUrl`. */
  tabletImageUrl?: string
  /** Phone screenshot, shown on the showcase phone. */
  mobileImageUrl?: string
  /** The two devices the showcase shows the project on. */
  devices: DevicePair
  /** A still image of the project on its two devices, for when 3D can't run. */
  devicesImageUrl?: string
  order: number
  isFeatured: boolean
}
