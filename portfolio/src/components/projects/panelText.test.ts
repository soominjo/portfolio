import { describe, expect, it } from 'vitest'
import { categoryLabel, titleSizeClass } from './panelText'

describe('titleSizeClass for phone slides', () => {
  it('sizes slide titles like the phone mockup', () => {
    expect(titleSizeClass('Flinki', 'slide')).toContain('text-[42px]')
    expect(titleSizeClass('Switchboard + more', 'slide')).toContain('text-[32px]')
    expect(titleSizeClass('Commission Monitoring System', 'slide')).toContain('text-[26px]')
  })

  it('steps slide titles down again on short screens', () => {
    expect(slideFontAt(titleSizeClass('Flinki', 'slide'), 390, 700)).toBe(36)
    expect(titleSizeClass('Commission Monitoring System', 'slide')).toContain('[@media(max-height:700px)]:text-[24px]')
  })

  // At 320 and 330 wide (a 360px Android set to a large display size), over 700px tall,
  // Switchboard and CADpractice broke mid-word at 42px; at 280 (a folded Galaxy Fold) 36px does.
  it('keeps a one-word title inside an upright slide at every phone width and height', () => {
    const classes = titleSizeClass('CADpractice', 'slide')
    for (let viewport = 280; viewport < 720; viewport += 2) {
      for (const height of [520, 700, 701, 900]) {
        expect(slideFontAt(classes, viewport, height) * ONE_WORD_RATIO, `${viewport}x${height}`).toBeLessThanOrEqual(viewport - SLIDE_PADDING)
      }
    }
  })

  it('keeps the large title size where it fits', () => {
    expect(slideFontAt(titleSizeClass('CADpractice', 'slide'), 390, 844)).toBe(42)
    expect(slideFontAt(titleSizeClass('CADpractice', 'slide'), 390, 664)).toBe(36)
  })
})

// The slide text's side padding (24px each side): the title column is the width less this.
const SLIDE_PADDING = 48

/**
 * The font size the upright slide's title classes give at a viewport: a plain size, max width
 * caps (width < cap; the narrowest that applies wins, as Tailwind orders them) and the 700px
 * short-screen step, which may be bounded by a min width. A cap and a short-screen step that
 * apply together must agree, so the answer never rests on the order Tailwind emits them in.
 */
function slideFontAt(classes: string, width: number, height: number): number {
  let size = 0
  const caps: Array<readonly [cap: number, px: number]> = []
  const shorts: number[] = []
  for (const token of classes.split(' ')) {
    const plain = /^text-\[(\d+)px\]$/.exec(token)
    if (plain) size = Number(plain[1])
    const capped = /^max-\[(\d+)px\]:text-\[(\d+)px\]$/.exec(token)
    if (capped && width < Number(capped[1])) caps.push([Number(capped[1]), Number(capped[2])])
    const short = /^\[@media\(max-height:700px\)(?:_and_\(min-width:(\d+)px\))?\]:text-\[(\d+)px\]$/.exec(token)
    if (short && height <= 700 && (short[1] === undefined || width >= Number(short[1]))) shorts.push(Number(short[2]))
  }
  const cap = [...caps].sort((a, b) => a[0] - b[0])[0]
  const applying = [...(cap ? [cap[1]] : []), ...shorts]
  if (new Set(applying).size > 1) throw new Error(`title rules disagree at ${width}x${height}: ${applying.join(', ')}`)
  return applying[0] ?? size
}

// Syne bold sets an 11-letter title like CADpractice about 6.9 times its font
// size wide. Desktop rows are 340px wide at 1024, 447px at 1280 and 514px at 1440.
const ONE_WORD_RATIO = 6.9

// The two-column (tablet) title column, measured in the browser. The side nav
// arrives at 768px and narrows it by 52px.
const TABLET_COLUMNS: ReadonlyArray<readonly [viewport: number, column: number]> = [
  [720, 316],
  [767, 340],
  [768, 288],
  [800, 304],
  [820, 314],
  [863, 336],
  [864, 336],
  [1023, 416],
]

const NAMED_SIZES: Readonly<Record<string, number>> = { '3xl': 30, '4xl': 36, '5xl': 48 }

/** The font size a list of Tailwind text classes gives at a viewport width (tab: is 720px). */
function fontAt(classes: string, viewport: number): number {
  let size = 0
  for (const token of classes.split(' ')) {
    const match = /^(?:(tab|min-\[(\d+)rem\]):)?text-(?:\[(\d+)px\]|(\dxl))$/.exec(token)
    if (!match) continue
    const [, variant, rem, px, named] = match
    const from = variant === undefined ? 0 : variant === 'tab' ? 720 : Number(rem) * 16
    if (viewport >= from) size = px ? Number(px) : NAMED_SIZES[named]
  }
  return size
}

describe('titleSizeClass for rows and the two-column layout', () => {
  it('keeps one-word titles inside a desktop row from 1024px up', () => {
    expect(titleSizeClass('CADpractice', 'regular')).toBe('text-5xl xl:text-6xl min-[90rem]:text-7xl')
  })

  // At 768 and 820 (iPad mini and Air) Switchboard and CADpractice broke mid-word.
  it('keeps a one-word title inside the two-column layout at every tablet width', () => {
    const classes = titleSizeClass('CADpractice', 'wide')
    for (const [viewport, column] of TABLET_COLUMNS) {
      expect(fontAt(classes, viewport) * ONE_WORD_RATIO, `${viewport}px`).toBeLessThanOrEqual(column)
    }
  })

  it('sizes longer titles for the two-column layout separately', () => {
    expect(titleSizeClass('Commission Monitoring System', 'wide')).toBe('text-3xl tab:text-4xl')
  })
})

// The sideways phone slide's title column (slide-wide, under 520px tall and
// 560 to 719px wide), measured in the browser.
const SIDEWAYS_COLUMNS: ReadonlyArray<readonly [viewport: number, column: number]> = [
  [560, 240],
  [568, 244],
  [599, 259.5],
  [600, 260],
  [640, 280],
  [719, 319.5],
]

// "Talent Management", the widest pair of words that should share a line, sets about 10.77
// times its font size wide in Syne bold (258.4px at 24px, measured in the browser).
const TWO_WORD_RATIO = 10.77

/** The font size a list of pixel text classes, some capped by a max width, gives at a viewport width. */
function sidewaysFontAt(classes: string, viewport: number): number {
  let size = 0
  for (const token of classes.split(' ')) {
    const match = /^(?:max-\[(\d+)px\]:)?text-\[(\d+)px\]$/.exec(token)
    // Tailwind's max width variants leave out the width itself (width < cap).
    if (match && (match[1] === undefined || viewport < Number(match[1]))) size = Number(match[2])
  }
  return size
}

describe('titleSizeClass for the sideways phone slide', () => {
  // At 568x320 (and 560 wide) Switchboard and CADpractice broke mid-word.
  it('keeps a one-word title inside its column at every sideways width', () => {
    const classes = titleSizeClass('CADpractice', 'slide-wide')
    for (const [viewport, column] of SIDEWAYS_COLUMNS) {
      expect(sidewaysFontAt(classes, viewport) * ONE_WORD_RATIO, `${viewport}px`).toBeLessThanOrEqual(column)
    }
  })

  // At 560 and 568 wide, Leads Management System and Talent Management System took three
  // lines at 24px, and the third was cut off on a 320px-tall screen.
  it('keeps the longest titles to two lines at every sideways width', () => {
    const classes = titleSizeClass('Talent Management System', 'slide-wide')
    for (const [viewport, column] of SIDEWAYS_COLUMNS) {
      expect(sidewaysFontAt(classes, viewport) * TWO_WORD_RATIO, `${viewport}px`).toBeLessThanOrEqual(column)
    }
  })

  // It only appears under 520px tall, so it needs no short-screen variant to
  // compete with, and keeps the short-screen sizes of the upright slide.
  it('keeps the short-screen slide sizes with no height variants', () => {
    expect(titleSizeClass('CADpractice', 'slide-wide')).toBe('text-[36px] max-[600px]:text-[32px]')
    expect(titleSizeClass('Switchboard + more', 'slide-wide')).toBe('text-[28px]')
    expect(titleSizeClass('Commission Monitoring System', 'slide-wide')).toBe('text-[24px] max-[600px]:text-[22px]')
  })
})

describe('categoryLabel', () => {
  it('names each category', () => {
    expect(categoryLabel('engineering')).toBe('Engineering')
    expect(categoryLabel('qa')).toBe('QA Engineering')
  })
})
