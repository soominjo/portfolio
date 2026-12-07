import { describe, expect, it } from 'vitest'
import { categoryLabel, titleSizeClass } from './panelText'

describe('titleSizeClass for phone slides', () => {
  it('sizes slide titles like the phone mockup', () => {
    expect(titleSizeClass('Flinki', 'slide')).toContain('text-[42px]')
    expect(titleSizeClass('Switchboard + more', 'slide')).toContain('text-[32px]')
    expect(titleSizeClass('Commission Monitoring System', 'slide')).toContain('text-[26px]')
  })

  it('steps slide titles down again on short screens', () => {
    expect(titleSizeClass('Flinki', 'slide')).toContain('[@media(max-height:700px)]:text-[36px]')
    expect(titleSizeClass('Commission Monitoring System', 'slide')).toContain('[@media(max-height:700px)]:text-[24px]')
  })
})

describe('categoryLabel', () => {
  it('names each category', () => {
    expect(categoryLabel('engineering')).toBe('Engineering')
    expect(categoryLabel('qa')).toBe('QA Engineering')
  })
})
