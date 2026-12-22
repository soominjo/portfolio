import { describe, expect, it } from 'vitest'
import type { Project } from '../../../../shared/types/project'
import { finishAt, orderForShowcase } from './showcaseOrder'
import { ENGINEERING_PROJECT } from './testProjects'

const project = (id: string): Project => ({ ...ENGINEERING_PROJECT, id, title: id })

describe('orderForShowcase', () => {
  it('orders projects by the id list, whatever order they come in', () => {
    const ordered = orderForShowcase([project('c'), project('a'), project('b')], ['a', 'b', 'c'])
    expect(ordered.map((p) => p.id)).toEqual(['a', 'b', 'c'])
  })

  it('puts projects missing from the list last, in their given order', () => {
    const ordered = orderForShowcase([project('x'), project('b'), project('y'), project('a')], ['a', 'b'])
    expect(ordered.map((p) => p.id)).toEqual(['a', 'b', 'x', 'y'])
  })

  it('leaves the array it is given untouched', () => {
    const given = [project('b'), project('a')]
    orderForShowcase(given, ['a', 'b'])
    expect(given.map((p) => p.id)).toEqual(['b', 'a'])
  })
})

describe('finishAt', () => {
  it('cycles finishes silver, black, white by position', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(finishAt)).toEqual(['silver', 'black', 'white', 'silver', 'black', 'white', 'silver'])
  })
})
