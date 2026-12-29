import { describe, expect, it } from 'vitest'
import { slotAt } from './graphGeometry'

// A graph 530px wide and 70px tall at (100, 200): 53 columns and 7 rows, 10px each.
const BOX = { left: 100, top: 200, width: 530, height: 70 }

describe('slotAt', () => {
  it('finds the column and the row under a point', () => {
    expect(slotAt({ x: 105, y: 205 }, BOX, 53)).toEqual({ week: 0, weekday: 0 })
    expect(slotAt({ x: 115, y: 235 }, BOX, 53)).toEqual({ week: 1, weekday: 3 })
    expect(slotAt({ x: 629, y: 269 }, BOX, 53)).toEqual({ week: 52, weekday: 6 })
  })

  it('counts the first pixel of a square as that square', () => {
    expect(slotAt({ x: 100, y: 200 }, BOX, 53)).toEqual({ week: 0, weekday: 0 })
    expect(slotAt({ x: 110, y: 210 }, BOX, 53)).toEqual({ week: 1, weekday: 1 })
  })

  it('spreads the columns over the width, however many there are', () => {
    expect(slotAt({ x: 364, y: 205 }, BOX, 2)).toEqual({ week: 0, weekday: 0 })
    expect(slotAt({ x: 366, y: 205 }, BOX, 2)).toEqual({ week: 1, weekday: 0 })
  })

  it('finds nothing outside the graph', () => {
    expect(slotAt({ x: 99, y: 205 }, BOX, 53)).toBeNull()
    expect(slotAt({ x: 630, y: 205 }, BOX, 53)).toBeNull()
    expect(slotAt({ x: 105, y: 199 }, BOX, 53)).toBeNull()
    expect(slotAt({ x: 105, y: 270 }, BOX, 53)).toBeNull()
  })

  // jsdom, and a graph that is not laid out yet, report a box of no size.
  it('finds nothing in a graph with no size, no columns, or a point that is not a number', () => {
    expect(slotAt({ x: 0, y: 0 }, { left: 0, top: 0, width: 0, height: 0 }, 53)).toBeNull()
    expect(slotAt({ x: 105, y: 205 }, BOX, 0)).toBeNull()
    expect(slotAt({ x: Number.NaN, y: 205 }, BOX, 53)).toBeNull()
    expect(slotAt({ x: 105, y: Number.NaN }, BOX, 53)).toBeNull()
  })
})
