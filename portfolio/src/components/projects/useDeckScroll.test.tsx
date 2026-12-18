import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useRef } from 'react'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { reducedMotion } from '../../test/controls'
import { nearestSlide, useDeckScroll } from './useDeckScroll'

const SLIDE_WIDTH = 390
const scrollTo: Mock = vi.fn()
const originalScrollTo = HTMLElement.prototype.scrollTo
const offsetLeft = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft')

function Harness({ startIndex = 0, onIndexChange }: { startIndex?: number; onIndexChange?: (index: number) => void }) {
  const track = useRef<HTMLDivElement>(null)
  const { index, scrolling, goTo, onKeyDown } = useDeckScroll(track, { startIndex, onIndexChange })
  return (
    <>
      <div ref={track} data-testid="track" tabIndex={0} onKeyDown={onKeyDown}>
        {[0, 1, 2].map((i) => (
          <div key={i} data-slide={i} />
        ))}
      </div>
      <p data-testid="index">{index}</p>
      <p data-testid="scrolling">{String(scrolling)}</p>
      <button type="button" onClick={() => goTo(2)}>
        last
      </button>
    </>
  )
}

function scrollTrackTo(left: number) {
  const track = screen.getByTestId('track')
  Object.defineProperty(track, 'scrollLeft', { configurable: true, writable: true, value: left })
  fireEvent.scroll(track)
}

describe('nearestSlide', () => {
  it('picks the slide whose rest is nearest the scroll position', () => {
    expect(nearestSlide(330, [0, 390, 780])).toBe(1)
    expect(nearestSlide(0, [0, 390, 780])).toBe(0)
    expect(nearestSlide(10_000, [0, 390, 780])).toBe(2)
  })
})

describe('useDeckScroll', () => {
  beforeAll(() => {
    HTMLElement.prototype.scrollTo = scrollTo as unknown as typeof HTMLElement.prototype.scrollTo
    // jsdom lays nothing out; each slide rests one width further along.
    Object.defineProperty(HTMLElement.prototype, 'offsetLeft', {
      configurable: true,
      get(this: HTMLElement) {
        const slide = this.dataset.slide
        return slide === undefined ? 0 : Number(slide) * SLIDE_WIDTH
      },
    })
  })

  afterAll(() => {
    HTMLElement.prototype.scrollTo = originalScrollTo
    if (offsetLeft) Object.defineProperty(HTMLElement.prototype, 'offsetLeft', offsetLeft)
  })

  beforeEach(() => scrollTo.mockClear())

  it('jumps to the start index without gliding', () => {
    render(<Harness startIndex={2} />)
    expect(scrollTo).toHaveBeenCalledWith({ left: 780, behavior: 'instant' })
    expect(screen.getByTestId('index')).toHaveTextContent('2')
  })

  it('follows the track when something else scrolls it (find in page, focus)', async () => {
    const onIndexChange = vi.fn()
    render(<Harness onIndexChange={onIndexChange} />)
    act(() => scrollTrackTo(780))
    await waitFor(() => expect(screen.getByTestId('index')).toHaveTextContent('2'))
    // The report runs in an effect after the render that shows it, so it is awaited too.
    await waitFor(() => expect(onIndexChange).toHaveBeenLastCalledWith(2))
  })

  it('reports scrolling until the scroll ends', async () => {
    render(<Harness />)
    act(() => scrollTrackTo(200))
    expect(screen.getByTestId('scrolling')).toHaveTextContent('true')
    act(() => {
      fireEvent(screen.getByTestId('track'), new Event('scrollend'))
    })
    await waitFor(() => expect(screen.getByTestId('scrolling')).toHaveTextContent('false'))
  })

  // A finger resting mid-swipe sends no scroll events, which is not the scroll ending.
  it('keeps scrolling while a finger holds the track still, and settles once it lifts', () => {
    vi.useFakeTimers()
    try {
      render(<Harness />)
      const track = screen.getByTestId('track')
      fireEvent.touchStart(track, { touches: [{ clientX: 300 }] })
      act(() => scrollTrackTo(200))
      act(() => vi.advanceTimersByTime(1000))
      expect(screen.getByTestId('scrolling')).toHaveTextContent('true')
      fireEvent.touchEnd(track, { touches: [] })
      act(() => vi.advanceTimersByTime(200))
      expect(screen.getByTestId('scrolling')).toHaveTextContent('false')
    } finally {
      vi.useRealTimers()
    }
  })

  // Each step of a mouse drag is a scroll of its own, and can end with a scrollend.
  it('keeps scrolling while the mouse button is down, even through a scrollend', () => {
    vi.useFakeTimers()
    try {
      render(<Harness />)
      const track = screen.getByTestId('track')
      fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, pointerId: 1, clientX: 300 })
      act(() => scrollTrackTo(200))
      act(() => {
        fireEvent(track, new Event('scrollend'))
        vi.advanceTimersByTime(1000)
      })
      expect(screen.getByTestId('scrolling')).toHaveTextContent('true')
      fireEvent.pointerUp(window, { pointerType: 'mouse', button: 0, pointerId: 1 })
      act(() => vi.advanceTimersByTime(200))
      expect(screen.getByTestId('scrolling')).toHaveTextContent('false')
    } finally {
      vi.useRealTimers()
    }
  })

  it('glides to a slide', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'last' }))
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 780, behavior: 'smooth' })
  })

  it('jumps instead of gliding with reduced motion', () => {
    reducedMotion.value = true
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'last' }))
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 780, behavior: 'instant' })
  })

  it('moves with the arrow keys', () => {
    render(<Harness />)
    fireEvent.keyDown(screen.getByTestId('track'), { key: 'ArrowRight' })
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 390, behavior: 'smooth' })
  })

  it('stops at the ends', () => {
    render(<Harness />)
    fireEvent.keyDown(screen.getByTestId('track'), { key: 'ArrowLeft' })
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 0, behavior: 'smooth' })
  })
})
