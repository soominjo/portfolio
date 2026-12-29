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

// The zigzag mirrors the pair on rows with the devices on the left, so each project has a mirrored still too.
const MIRRORED_SUFFIX = '-mirrored'

/** Where a project's still lives under public/, and the URL the page loads it from. */
export function stillPath(projectId: string, mirrored = false): string {
  return `/projects/devices/${projectId}${mirrored ? MIRRORED_SUFFIX : ''}.webp`
}

/** What `npm run stills` renders: a plain and a mirrored still for every project. */
export function stillKeys(projectIds: readonly string[]): string[] {
  return projectIds.flatMap((id) => [id, `${id}${MIRRORED_SUFFIX}`])
}

/**
 * What one run of `npm run stills` renders: every project's stills when no id
 * is asked for, otherwise only the asked projects', in showcase order. An id
 * that is not a project is an error, so a typo never passes for a finished run.
 */
export function stillKeysFor(projectIds: readonly string[], wanted: readonly string[]): string[] {
  const unknown = wanted.find((id) => !projectIds.includes(id))
  if (unknown !== undefined) throw new Error(`No featured project "${unknown}".`)
  return stillKeys(wanted.length === 0 ? projectIds : projectIds.filter((id) => wanted.includes(id)))
}

/** The project and the mirroring a render key stands for. */
export function parseStillKey(key: string): { projectId: string; mirrored: boolean } {
  const mirrored = key.endsWith(MIRRORED_SUFFIX)
  return { projectId: mirrored ? key.slice(0, -MIRRORED_SUFFIX.length) : key, mirrored }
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
