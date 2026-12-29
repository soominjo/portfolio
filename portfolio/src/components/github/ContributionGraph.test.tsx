import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { reducedMotion } from '../../test/controls'
import { SAMPLE_ACTIVITY, SAMPLE_COUNTS, weeksFrom } from './activityFixtures'
import { ContributionGraph } from './ContributionGraph'

const LABEL = '45 contributions in the last year, on 12 days'
const mouse = { pointerType: 'mouse' }
const touch = { pointerType: 'touch' }

function renderGraph(shown = true) {
  return render(<ContributionGraph weeks={SAMPLE_ACTIVITY.weeks} label={LABEL} shown={shown} />)
}

const graph = (): HTMLElement => screen.getByRole('img', { name: LABEL })
const columns = (): HTMLElement[] => [...graph().children] as HTMLElement[]
const tip = (): HTMLElement | null => screen.queryByTestId('day-tip')

function square(date: string): HTMLElement {
  const element = graph().querySelector<HTMLElement>(`[data-date="${date}"]`)
  if (!element) throw new Error(`No square drawn for ${date}`)
  return element
}

/** jsdom lays nothing out, so the graph is given a box: 10px a column and 10px a row, at (100, 200). */
function layOut(): HTMLElement {
  const element = graph()
  const box = { left: 100, top: 200, width: 40, height: 70, right: 140, bottom: 270, x: 100, y: 200, toJSON: () => ({}) }
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(box)
  return element
}

/** The middle of a square in that box, by its column and its row (0 is Sunday). */
const at = (week: number, weekday: number) => ({ clientX: 100 + week * 10 + 5, clientY: 200 + weekday * 10 + 5 })

function tap(element: Element, point: { clientX: number; clientY: number }): void {
  fireEvent.pointerDown(element, { ...touch, ...point })
  fireEvent.click(element, point)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('ContributionGraph', () => {
  // Review focus: GitHub's first week starts mid-week and its last week is short.
  it("draws one square per day on its weekday's row", () => {
    renderGraph()
    const dates = columns().map((column) => [...column.children].map((slot) => slot.getAttribute('data-date')))

    expect(dates).toEqual([
      [null, null, null, null, '2026-12-03', '2026-12-04', '2026-12-05'],
      ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12'],
      ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'],
      ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', null, null],
    ])
  })

  it('shades each square by its level, each level its own way', () => {
    renderGraph()
    const byLevel = ['2026-12-04', '2026-12-06', '2026-12-03', '2026-12-14', '2026-12-09'].map(square)

    expect(byLevel.map((element) => element.getAttribute('data-level'))).toEqual(['0', '1', '2', '3', '4'])
    expect(new Set(byLevel.map((element) => element.className)).size).toBe(5)
    // Two days of one level look the same.
    expect(square('2026-12-05').className).toBe(square('2026-12-03').className)
  })

  it('is one image to assistive tech, with its labels kept out of what is read', () => {
    renderGraph()
    expect(graph()).toBeInTheDocument()
    for (const label of ['Dec', 'Mon', 'Wed', 'Fri']) {
      expect(screen.getByText(label).closest('[aria-hidden="true"]')).not.toBeNull()
    }
  })

  it('names each month over its first week, and leaves out a crowded first one', () => {
    // Sunday 25 October to Thursday 24 December 2026: October has one week before November starts.
    const weeks = weeksFrom('2026-10-25', Array.from({ length: 61 }, () => 1))
    render(<ContributionGraph weeks={weeks} label="61 contributions" shown />)

    expect(screen.queryByText('Oct')).toBeNull()
    expect(screen.getByText('Nov').style.gridColumnStart).toBe('2')
    expect(screen.getByText('Dec').style.gridColumnStart).toBe('7')
  })

  describe('with a mouse', () => {
    it('names the day under the pointer', () => {
      renderGraph()
      const element = layOut()
      expect(tip()).toBeNull()

      fireEvent.pointerOver(element, { ...mouse, ...at(1, 3) })
      expect(tip()).toHaveTextContent('12 contributions · Dec 9, 2026')

      fireEvent.pointerOver(element, { ...mouse, ...at(0, 4) })
      expect(tip()).toHaveTextContent('3 contributions · Dec 3, 2026')

      fireEvent.pointerOver(element, { ...mouse, ...at(3, 4) })
      expect(tip()).toHaveTextContent('1 contribution · Dec 24, 2026')

      fireEvent.pointerOver(element, { ...mouse, ...at(1, 1) })
      expect(tip()).toHaveTextContent('No contributions · Dec 7, 2026')
    })

    it('names a day from the gap beside its square too', () => {
      renderGraph()
      layOut()
      // Over a column, not a square: the pointer is between two squares.
      fireEvent.pointerOver(columns()[1], { ...mouse, clientX: 119, clientY: 239 })
      expect(tip()).toHaveTextContent('12 contributions · Dec 9, 2026')
    })

    it('says nothing over a slot outside the calendar', () => {
      renderGraph()
      const element = layOut()
      fireEvent.pointerOver(element, { ...mouse, ...at(1, 3) })
      fireEvent.pointerOver(element, { ...mouse, ...at(0, 0) })
      expect(tip()).toBeNull()

      fireEvent.pointerOver(element, { ...mouse, ...at(3, 6) })
      expect(tip()).toBeNull()
    })

    it('lets go of the day when the pointer leaves the graph', () => {
      renderGraph()
      const element = layOut()
      fireEvent.pointerOver(element, { ...mouse, ...at(1, 3) })
      fireEvent.pointerLeave(element, mouse)
      expect(tip()).toBeNull()
    })

    it('does not treat a click as a tap', () => {
      renderGraph()
      const element = layOut()
      fireEvent.pointerOver(element, { ...mouse, ...at(1, 3) })
      fireEvent.pointerDown(element, { ...mouse, ...at(1, 3) })
      fireEvent.click(element, at(1, 3))
      expect(tip()).toHaveTextContent('12 contributions · Dec 9, 2026')
    })
  })

  describe('with a finger', () => {
    it('names the tapped day, and lets go of it on a second tap', () => {
      renderGraph()
      const element = layOut()

      tap(element, at(2, 1))
      expect(tip()).toHaveTextContent('7 contributions · Dec 14, 2026')

      tap(element, at(1, 3))
      expect(tip()).toHaveTextContent('12 contributions · Dec 9, 2026')

      tap(element, at(1, 3))
      expect(tip()).toBeNull()
    })

    // A finger's "hover" ends the moment it lifts, so it would only flash the tip.
    it('ignores the hover a touch sends', () => {
      renderGraph()
      const element = layOut()
      fireEvent.pointerOver(element, { ...touch, ...at(1, 3) })
      expect(tip()).toBeNull()

      tap(element, at(1, 3))
      fireEvent.pointerLeave(element, touch)
      expect(tip()).toHaveTextContent('12 contributions · Dec 9, 2026')
    })

    it('lets go of the day on a tap outside the graph', () => {
      renderGraph()
      const element = layOut()
      tap(element, at(1, 3))
      fireEvent.pointerDown(document.body, touch)
      expect(tip()).toBeNull()
    })

    it('lets go of the day on Escape, and when the window changes size', () => {
      renderGraph()
      const element = layOut()

      tap(element, at(1, 3))
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(tip()).toBeNull()

      tap(element, at(1, 3))
      fireEvent.keyDown(document, { key: 'Enter' })
      expect(tip()).not.toBeNull()
      fireEvent(window, new Event('resize'))
      expect(tip()).toBeNull()
    })
  })

  describe('placing the tip', () => {
    const box = (left: number, top: number, width: number, height: number) => ({
      left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}),
    })

    /**
     * A phone: the graph's frame starts 24px into a 390px screen and 150px
     * down it, the square for `date` is 5px wide at `squareLeft` across the
     * screen and 220px down it, and the tip is 222px wide.
     */
    function layOutPhone(date: string, squareLeft: number): HTMLElement {
      const element = layOut()
      vi.spyOn(element.parentElement as HTMLElement, 'getBoundingClientRect').mockReturnValue(box(24, 150, 342, 80))
      vi.spyOn(square(date), 'getBoundingClientRect').mockReturnValue(box(squareLeft, 220, 5, 5))
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(222)
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(390)
      return element
    }

    it('centres the tip over its square, a little above it', () => {
      renderGraph()
      fireEvent.pointerOver(layOutPhone('2026-12-09', 190), { ...mouse, ...at(1, 3) })

      // The square's middle is 168.5px into the frame, and half the tip is 111px.
      expect(tip()?.style.left).toBe('57.5px')
      // The square's top is 70px down the frame; the tip's foot stops 8px above it.
      expect(tip()?.style.top).toBe('62px')
      expect(tip()).toHaveClass('-translate-y-full')
    })

    it('slides the tip back on screen beside the right edge', () => {
      renderGraph()
      fireEvent.pointerOver(layOutPhone('2026-12-24', 361), { ...mouse, ...at(3, 4) })

      // Centred, its right edge would be 474.5px across a 390px screen; it stops 8px short of the edge.
      expect(tip()?.style.left).toBe('136px')
    })

    it('slides the tip back on screen beside the left edge', () => {
      renderGraph()
      fireEvent.pointerOver(layOutPhone('2026-12-03', 24), { ...mouse, ...at(0, 4) })

      // Centred, its left edge would be 84.5px off the screen; it starts 8px in, which is 16px left of the frame.
      expect(tip()?.style.left).toBe('-16px')
    })

    // Seen on a phone in a real browser: a box centred with a sideways transform
    // still counted where it landed, past the screen edge, and the page scrolled.
    it('is one box placed by its left edge, with nothing shifted sideways around it', () => {
      renderGraph()
      fireEvent.pointerOver(layOutPhone('2026-12-24', 361), { ...mouse, ...at(3, 4) })

      expect(tip()).toHaveTextContent(/^1 contribution · Dec 24, 2026$/)
      expect(tip()?.children).toHaveLength(0)
      expect(tip()).not.toHaveClass('-translate-x-1/2')
    })

    it('rings the square being looked at', () => {
      renderGraph()
      fireEvent.pointerOver(layOutPhone('2026-12-09', 190), { ...mouse, ...at(1, 3) })

      const ring = screen.getByTestId('day-ring')
      expect([ring.style.left, ring.style.top, ring.style.width, ring.style.height]).toEqual(['166px', '70px', '5px', '5px'])
    })
  })

  // The live calendar can replace the saved one while a day is being looked at.
  it('lets go of the day when the calendar changes, and not when it is only drawn again', () => {
    const { rerender } = renderGraph()
    const element = layOut()
    fireEvent.pointerOver(element, { ...mouse, ...at(1, 3) })

    rerender(<ContributionGraph weeks={SAMPLE_ACTIVITY.weeks} label={LABEL} shown />)
    expect(tip()).toHaveTextContent('12 contributions · Dec 9, 2026')

    const later = weeksFrom('2026-12-03', SAMPLE_COUNTS.map((count) => count + 1))
    rerender(<ContributionGraph weeks={later} label={LABEL} shown />)
    expect(tip()).toBeNull()

    // The new calendar's days can be looked at straight away.
    fireEvent.pointerOver(element, { ...mouse, ...at(1, 3) })
    expect(tip()).toHaveTextContent('13 contributions · Dec 9, 2026')
  })

  // Seen at 1024px wide in a real browser: the names' 9.5px lines were taller
  // than the 8.45px squares, so they stretched every row and the squares grew
  // past their columns. Size containment keeps them out of the row heights,
  // so the column needs a width of its own: three letters of a fixed-width font.
  it('keeps the weekday names from sizing the rows', () => {
    renderGraph()
    expect(screen.getByText('Mon').parentElement).toHaveClass('[contain:size]', 'w-[3ch]')
  })

  it('gives the weekday names the readable grey the month names have', () => {
    renderGraph()
    for (const name of ['Dec', 'Mon']) {
      expect(screen.getByText(name).parentElement, name).toHaveClass('text-slate-400', 'light:text-slate-600')
    }
  })

  it('keeps the tip out of what assistive tech reads', () => {
    renderGraph()
    const element = layOut()
    fireEvent.pointerOver(element, { ...mouse, ...at(1, 3) })
    expect(tip()?.closest('[aria-hidden="true"]')).not.toBeNull()
  })

  describe('coming into view', () => {
    it('keeps its columns hidden until it is shown', () => {
      renderGraph(false)
      for (const column of columns()) expect(column).toHaveClass('opacity-0')
    })

    it('fades the columns in one after another, left to right', () => {
      renderGraph(true)
      for (const column of columns()) expect(column).not.toHaveClass('opacity-0')
      expect(columns().map((column) => column.style.transitionDelay)).toEqual(['0ms', '12ms', '24ms', '36ms'])
    })

    it('shows every column at once under reduced motion', () => {
      reducedMotion.value = true
      renderGraph(false)
      for (const column of columns()) {
        expect(column).not.toHaveClass('opacity-0')
        expect(column.style.transitionDelay).toBe('')
      }
    })
  })
})
