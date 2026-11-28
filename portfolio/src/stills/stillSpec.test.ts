import { describe, expect, it } from 'vitest'
import { COMPOSITION } from '../components/three/devices/framing'
import { STILL_QUALITY, STILL_SIZE, stillPath, stillProblems } from './stillSpec'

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
