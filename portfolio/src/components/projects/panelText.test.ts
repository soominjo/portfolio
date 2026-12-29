import { describe, expect, it } from 'vitest'
import { categoryLabel, metaLine, titleSizeClass } from './panelText'

describe('titleSizeClass for phone slides', () => {
  it('sizes slide titles like the phone mockup', () => {
    expect(titleSizeClass('Flinki', 'slide')).toContain('text-[42px]')
    expect(titleSizeClass('Switchboard + more', 'slide')).toContain('text-[32px]')
    expect(titleSizeClass('Commission Monitoring System', 'slide')).toContain('text-[26px]')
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
    expect(slideFontAt(titleSizeClass('CADpractice', 'slide'), 390, 664)).toBe(42)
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

const NAMED_SIZES: Readonly<Record<string, number>> = { '3xl': 30, '4xl': 36, '5xl': 48, '6xl': 60, '7xl': 72 }

/** The font size a list of Tailwind text classes gives at a viewport width (tab: is 720px, xl: 1280px). */
function fontAt(classes: string, viewport: number): number {
  let size = 0
  for (const token of classes.split(' ')) {
    const match = /^(?:(tab|xl|min-\[(\d+)rem\]):)?text-(?:\[(\d+)px\]|(\dxl))$/.exec(token)
    if (!match) continue
    const [, variant, rem, px, named] = match
    const from = variant === undefined ? 0 : variant === 'tab' ? 720 : variant === 'xl' ? 1280 : Number(rem) * 16
    if (viewport >= from) size = px ? Number(px) : NAMED_SIZES[named]
  }
  return size
}

// A desktop row's text column, at the widths where the large title steps up
// (the same measurements as ONE_WORD_RATIO's note).
const DESKTOP_ROWS: ReadonlyArray<readonly [viewport: number, column: number]> = [
  [1024, 340],
  [1280, 447],
  [1440, 514],
]

// BrighterMind, project 15, is the first one-word title of 12 letters. Measured
// in the browser on 2026-12-24 in the title's own type (Syne bold, tight
// tracking) it sets 6.83 times its font size wide, a shade under CADpractice's
// 6.85, so 12 letters keep the large scale.
const TWELVE_LETTER_RATIO = 6.84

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

  it('keeps a 12-letter one-word title inside every column', () => {
    const title = 'BrighterMind'
    expect(title).toHaveLength(12)
    const row = titleSizeClass(title, 'regular')
    for (const [viewport, column] of DESKTOP_ROWS) {
      expect(fontAt(row, viewport) * TWELVE_LETTER_RATIO, `row at ${viewport}px`).toBeLessThanOrEqual(column)
    }
    const twoColumns = titleSizeClass(title, 'wide')
    for (const [viewport, column] of TABLET_COLUMNS) {
      expect(fontAt(twoColumns, viewport) * TWELVE_LETTER_RATIO, `two columns at ${viewport}px`).toBeLessThanOrEqual(column)
    }
    const slide = titleSizeClass(title, 'slide')
    for (let viewport = 280; viewport < 720; viewport += 2) {
      for (const height of [520, 700, 701, 900]) {
        expect(slideFontAt(slide, viewport, height) * TWELVE_LETTER_RATIO, `slide at ${viewport}x${height}`).toBeLessThanOrEqual(viewport - SLIDE_PADDING)
      }
    }
  })
})

describe('metaLine', () => {
  it('calls the capstone a capstone project, then names the role', () => {
    expect(metaLine({ type: 'capstone', role: 'Full-Stack Developer' })).toBe('Capstone Project · Full-Stack Developer')
  })
})

describe('categoryLabel', () => {
  it('names each category', () => {
    expect(categoryLabel('engineering')).toBe('Engineering')
    expect(categoryLabel('qa')).toBe('QA Engineering')
  })
})
