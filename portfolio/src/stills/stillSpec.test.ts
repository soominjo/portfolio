import { describe, expect, it } from 'vitest'
import { COMPOSITION } from '../components/three/devices/framing'
import { STILL_QUALITY, STILL_SIZE, stillPath } from './stillSpec'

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
