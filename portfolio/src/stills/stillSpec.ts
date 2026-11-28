import type { ScreenReport } from '../components/three/devices/deviceTypes'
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

/**
 * Why a still must not be saved, one line each; none when it is fine. Stills
 * ship as images, so a screenshot that failed to load, or placeholder text in
 * a stand-in font, would otherwise go out without anyone noticing.
 */
export function stillProblems(projectId: string, screens: ScreenReport, fontsLoaded: boolean): string[] {
  const problems = screens.failedUrls.map((url) => `${projectId}: ${url} failed to load, so a placeholder would show on its screen`)
  if (!fontsLoaded) {
    problems.push(`${projectId}: the site's fonts did not load (offline?), so the phone placeholders would use a stand-in font`)
  }
  return problems
}
