import { describe, expect, it } from 'vitest'
import { COMPOSITION } from '../components/three/devices/framing'
import { parseStillKey, STILL_QUALITY, STILL_SIZE, stillKeys, stillKeysFor, stillPath, stillProblems } from './stillSpec'

describe('stillSpec', () => {
  it("renders stills in the composition's shape, so a contained still frames the devices like the 3D view", () => {
    expect(STILL_SIZE.width / STILL_SIZE.height).toBeCloseTo(COMPOSITION.width / COMPOSITION.height, 2)
  })

  it('renders them sharp enough for a device cell on a retina screen', () => {
    expect(STILL_SIZE.width).toBeGreaterThanOrEqual(1200)
  })

  it('encodes with a WebP quality the browser accepts', () => {
    expect(STILL_QUALITY).toBeGreaterThan(0)
    expect(STILL_QUALITY).toBeLessThanOrEqual(1)
  })

  it('names each still after its project, beside the screenshots', () => {
    expect(stillPath('flinki')).toBe('/projects/devices/flinki.webp')
  })
})

describe('stillProblems', () => {
  it('finds nothing wrong when every screenshot loaded and the fonts are in', () => {
    expect(stillProblems('flinki', { failedUrls: [] }, true)).toEqual([])
  })

  it('refuses a still with a screenshot that failed to load', () => {
    expect(stillProblems('flinki', { failedUrls: ['/projects/flinki.webp'] }, true)).toEqual([
      'flinki: /projects/flinki.webp failed to load, so a placeholder would show on its screen',
    ])
  })

  it('refuses a still drawn before the fonts loaded, as when offline', () => {
    expect(stillProblems('flinki', { failedUrls: [] }, false)).toEqual([
      "flinki: the site's fonts did not load (offline?), so the phone placeholders would use a stand-in font",
    ])
  })
})

describe('mirrored stills', () => {
  it('names a mirrored still beside the plain one', () => {
    expect(stillPath('flinki', true)).toBe('/projects/devices/flinki-mirrored.webp')
  })

  it('renders a plain and a mirrored still for every project', () => {
    expect(stillKeys(['flinki', 'reviva'])).toEqual(['flinki', 'flinki-mirrored', 'reviva', 'reviva-mirrored'])
  })

  it('reads a render key back into its project and whether it is mirrored', () => {
    expect(parseStillKey('flinki')).toEqual({ projectId: 'flinki', mirrored: false })
    expect(parseStillKey('flinki-mirrored')).toEqual({ projectId: 'flinki', mirrored: true })
  })

  it('names the file a render key saves to, as the stills script checks', () => {
    expect(stillPath(parseStillKey('reviva-mirrored').projectId, true)).toBe('/projects/devices/reviva-mirrored.webp')
  })
})

// `npm run stills -- <id>`: a new project's two stills without redrawing the rest.
describe('rendering only some projects', () => {
  it('renders every project when none is asked for', () => {
    expect(stillKeysFor(['flinki', 'reviva'], [])).toEqual(['flinki', 'flinki-mirrored', 'reviva', 'reviva-mirrored'])
  })

  it('renders only the projects asked for, in showcase order', () => {
    expect(stillKeysFor(['flinki', 'tms', 'reviva'], ['reviva', 'flinki'])).toEqual(['flinki', 'flinki-mirrored', 'reviva', 'reviva-mirrored'])
  })

  it('renders a project asked for twice once', () => {
    expect(stillKeysFor(['flinki', 'reviva'], ['reviva', 'reviva'])).toEqual(['reviva', 'reviva-mirrored'])
  })

  it('refuses an id that is not a project, and names it', () => {
    expect(() => stillKeysFor(['flinki', 'reviva'], ['flinky', 'reviva'])).toThrow('No featured project "flinky"')
  })
})
