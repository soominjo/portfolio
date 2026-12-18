import { describe, expect, it } from 'vitest'
import { placeOver } from './stageBox'

const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height }) as DOMRectReadOnly

describe('placeOver', () => {
  it('places the stage over the target, relative to its container', () => {
    expect(placeOver(rect(100, 2000, 1200, 4000), rect(700, 2600, 500, 330))).toEqual({ left: 600, top: 600, width: 500, height: 330 })
  })

  it('works when the container has scrolled partly off screen', () => {
    expect(placeOver(rect(0, -1500, 390, 3000), rect(16, -1300, 358, 300))).toEqual({ left: 16, top: 200, width: 358, height: 300 })
  })
})
