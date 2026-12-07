import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import type { Project } from '../../../../shared/types/project'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { toDeviceSlide } from './deviceSlides'
import { SHORT_SCREEN_QUERY, SHORT_WIDE_QUERY, SwipeDeck } from './SwipeDeck'
import { ENGINEERING_PROJECT, QA_PROJECT, mockMediaQueries } from './testProjects'

interface LiveProps {
  target: HTMLElement | null
  activeIndex: number
  hidden?: boolean
}
const live = vi.hoisted(() => ({ props: null as LiveProps | null }))

// The real live stage needs WebGL; this stand-in records what it was given.
vi.mock('./LiveStage', () => ({
  LiveStage: (props: LiveProps) => {
    live.props = props
    return <div data-testid="live-stage" />
  },
}))

const SLIDE_WIDTH = 390
const scrollTo: Mock = vi.fn()
const originalScrollTo = HTMLElement.prototype.scrollTo
const offsetLeft = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft')

const PRACTICES = ['Manual Testing', 'Test Planning', 'Regression Testing', 'UI/UX QA']
const PROJECTS: Project[] = [
  ENGINEERING_PROJECT,
  { ...QA_PROJECT, id: 'switchboard', title: 'Switchboard', techStack: PRACTICES },
  { ...QA_PROJECT, id: 'cadpractice', title: 'CADpractice', techStack: PRACTICES },
]
const SLIDES: DeviceSlide[] = PROJECTS.map((project, index) => toDeviceSlide(project, index))

function renderDeck({ startIndex = 0, onActiveChange = vi.fn(), onOpenDetails = vi.fn() } = {}) {
  render(<SwipeDeck projects={PROJECTS} slides={SLIDES} theme="dark" startIndex={startIndex} onActiveChange={onActiveChange} onOpenDetails={onOpenDetails} />)
  return { onActiveChange, onOpenDetails }
}

function track(): HTMLElement {
  return screen.getByRole('region', { name: 'Featured projects' }).querySelector('[data-deck-track]') as HTMLElement
}

function slide(n: number): HTMLElement {
  return screen.getByRole('group', { name: new RegExp(`^${n} of 3:`) })
}

describe('SwipeDeck', () => {
  beforeAll(() => {
    HTMLElement.prototype.scrollTo = scrollTo as unknown as typeof HTMLElement.prototype.scrollTo
    Object.defineProperty(HTMLElement.prototype, 'offsetLeft', {
      configurable: true,
      get(this: HTMLElement) {
        const index = this.dataset.slide
        return index === undefined ? 0 : Number(index) * SLIDE_WIDTH
      },
    })
  })

  afterAll(() => {
    HTMLElement.prototype.scrollTo = originalScrollTo
    if (offsetLeft) Object.defineProperty(HTMLElement.prototype, 'offsetLeft', offsetLeft)
  })

  beforeEach(() => scrollTo.mockClear())
  afterEach(() => {
    live.props = null
  })

  it('shows every project as a slide that screen readers can read', () => {
    renderDeck()
    const slides = screen.getAllByRole('group', { name: /of 3:/ })
    expect(slides.map((element) => element.getAttribute('aria-label'))).toEqual(['1 of 3: Flinki', '2 of 3: Switchboard', '3 of 3: CADpractice'])
    for (const element of slides) {
      expect(element).toHaveAttribute('aria-roledescription', 'slide')
      expect(element).not.toHaveAttribute('aria-hidden')
      expect(element).not.toHaveAttribute('inert')
    }
  })

  it('starts at the start index', () => {
    renderDeck({ startIndex: 1 })
    expect(scrollTo).toHaveBeenCalledWith({ left: SLIDE_WIDTH, behavior: 'instant' })
    expect(screen.getByRole('button', { name: 'Next: CADpractice' })).toBeInTheDocument()
  })

  it('previews the next project and moves to it', () => {
    renderDeck()
    fireEvent.click(screen.getByRole('button', { name: 'Next: Switchboard' }))
    expect(scrollTo).toHaveBeenLastCalledWith({ left: SLIDE_WIDTH, behavior: 'smooth' })
  })

  it('offers Back to first on the last project', () => {
    renderDeck({ startIndex: 2 })
    fireEvent.click(screen.getByRole('button', { name: 'Back to first: Flinki' }))
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 0, behavior: 'smooth' })
  })

  it('keeps Previous usable but disables it on the first project', () => {
    renderDeck()
    expect(screen.getByRole('button', { name: 'Previous project' })).toBeDisabled()
  })

  it('goes back with Previous', () => {
    renderDeck({ startIndex: 2 })
    fireEvent.click(screen.getByRole('button', { name: 'Previous project' }))
    expect(scrollTo).toHaveBeenLastCalledWith({ left: SLIDE_WIDTH, behavior: 'smooth' })
  })

  it('brings a slide into view at once when focus lands in it', () => {
    renderDeck()
    act(() => within(slide(3)).getByRole('button', { name: 'View more about CADpractice' }).focus())
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 2 * SLIDE_WIDTH, behavior: 'instant' })
  })

  it('reports the project on screen and updates the Next label as the track scrolls', async () => {
    const { onActiveChange } = renderDeck()
    act(() => {
      Object.defineProperty(track(), 'scrollLeft', { configurable: true, writable: true, value: SLIDE_WIDTH })
      fireEvent.scroll(track())
    })
    await waitFor(() => expect(onActiveChange).toHaveBeenLastCalledWith(1))
    expect(screen.getByRole('button', { name: 'Next: CADpractice' })).toBeInTheDocument()
  })

  it('hides the live stage while the track scrolls', () => {
    renderDeck()
    act(() => fireEvent.scroll(track()))
    expect(live.props?.hidden).toBe(true)
  })

  it('puts the live stage over the device cell of the slide on screen', async () => {
    renderDeck({ startIndex: 1 })
    await waitFor(() => expect(live.props?.target).toBe(within(slide(2)).getByTestId('device-cell')))
    expect(live.props?.activeIndex).toBe(1)
  })

  it('lets long text scroll inside its slide instead of running under the controls', () => {
    renderDeck()
    const text = within(slide(1)).getByTestId('slide-text')
    expect(text).toHaveClass('overflow-y-auto')
    expect(text).toHaveClass('min-h-0')
  })

  it('steps the device box down on short screens and hides it on very short ones', () => {
    renderDeck()
    const cell = within(slide(1)).getByTestId('device-cell')
    expect(cell.className).toContain('[@media(max-height:619px)]:h-[clamp(120px,calc(100svh-483px),332px)]')
    expect(cell.className).toContain('[@media(max-height:519px)]:hidden')
  })

  it('switches the text to two columns on short, wide screens', () => {
    const media = mockMediaQueries({ [SHORT_WIDE_QUERY]: true, [SHORT_SCREEN_QUERY]: true })
    try {
      renderDeck()
      expect(within(slide(1)).getByRole('article')).toHaveAttribute('data-layout', 'wide')
    } finally {
      media.restore()
    }
  })

  it('keeps QA chips to one row on short screens', () => {
    const media = mockMediaQueries({ [SHORT_SCREEN_QUERY]: true })
    try {
      renderDeck()
      expect(within(slide(2)).getByText('+2 more')).toBeInTheDocument()
    } finally {
      media.restore()
    }
  })

  it('opens the details of the project asked for', () => {
    const { onOpenDetails } = renderDeck()
    fireEvent.click(within(slide(2)).getByRole('button', { name: 'View more about Switchboard' }))
    expect(onOpenDetails).toHaveBeenCalledWith(PROJECTS[1])
  })
})
