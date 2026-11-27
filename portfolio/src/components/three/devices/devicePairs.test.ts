import { describe, expect, it } from 'vitest'
import { describePair, PAIR_DEVICES, pairHas } from './devicePairs'

describe('PAIR_DEVICES', () => {
  it('names the main device first and the one beside it second', () => {
    expect(PAIR_DEVICES).toEqual({
      'laptop+phone': { main: 'laptop', companion: 'phone' },
      'laptop+tablet': { main: 'laptop', companion: 'tablet' },
      'pc+phone': { main: 'pc', companion: 'phone' },
      'tablet+phone': { main: 'tablet', companion: 'phone' },
    })
  })
})

describe('pairHas', () => {
  it('finds a device whether it is the main one or the one beside it', () => {
    expect(pairHas('tablet+phone', 'tablet')).toBe(true)
    expect(pairHas('laptop+tablet', 'tablet')).toBe(true)
    expect(pairHas('pc+phone', 'phone')).toBe(true)
  })

  it('says no for a device the pair leaves out', () => {
    expect(pairHas('pc+phone', 'laptop')).toBe(false)
    expect(pairHas('laptop+phone', 'tablet')).toBe(false)
  })
})

describe('describePair', () => {
  it.each([
    ['laptop+phone', 'a laptop and a phone'],
    ['laptop+tablet', 'a laptop and a tablet'],
    ['pc+phone', 'a desktop and a phone'],
    ['tablet+phone', 'a tablet and a phone'],
  ] as const)('reads %s as "%s"', (pair, words) => {
    expect(describePair(pair)).toBe(words)
  })
})
