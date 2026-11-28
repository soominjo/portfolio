import { COMPOSITION } from '../components/three/devices/framing'

// The still of each project's devices: rendered from the real 3D scene by
// `npm run stills` (scripts/render-device-stills.ts driving stills.html), with a
// transparent background so it sits on either theme.

const STILL_HEIGHT = 900

/** Pixel size of every still: the composition's shape, so a contained still frames the devices like the 3D view. */
export const STILL_SIZE = {
  width: Math.round((STILL_HEIGHT * COMPOSITION.width) / COMPOSITION.height),
  height: STILL_HEIGHT,
} as const

/** WebP quality, 0..1. */
export const STILL_QUALITY = 0.9

/** Where a project's still lives under public/, and the URL the page loads it from. */
export function stillPath(projectId: string): string {
  return `/projects/devices/${projectId}.webp`
}
