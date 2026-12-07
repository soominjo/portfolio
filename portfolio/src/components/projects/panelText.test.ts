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

// Syne bold sets an 11-letter title like CADpractice about 6.9 times its font
// size wide. These sizes keep it inside the narrowest column each one meets:
// 340px on a 1024px row, 447px at 1280, 514px at 1440; in the two-column
// layout, 276px on a phone held sideways (640), 316px at 720 and 356px at 800.
describe('titleSizeClass for rows and the two-column layout', () => {
  it('keeps one-word titles inside a desktop row from 1024px up', () => {
    expect(titleSizeClass('CADpractice', 'regular')).toBe('text-5xl xl:text-6xl min-[90rem]:text-7xl')
  })

  it('sizes titles for the two-column layout separately, from phones held sideways to tablets', () => {
    expect(titleSizeClass('CADpractice', 'wide')).toBe('text-4xl tab:text-[44px] min-[50rem]:text-5xl')
    expect(titleSizeClass('Commission Monitoring System', 'wide')).toBe('text-3xl tab:text-4xl')
  })
})

describe('categoryLabel', () => {
  it('names each category', () => {
    expect(categoryLabel('engineering')).toBe('Engineering')
    expect(categoryLabel('qa')).toBe('QA Engineering')
  })
})
