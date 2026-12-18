import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import type { Project } from '../../../../shared/types/project'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { toDeviceSlide } from './deviceSlides'
import { NARROW_QUERY, SHORT_SCREEN_QUERY, SHORT_WIDE_QUERY, SwipeDeck, VERY_SHORT_QUERY } from './SwipeDeck'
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
// SHORT_WIDE_QUERY as a Tailwind variant: phones held sideways.
const SIDEWAYS = '[@media(max-height:519px)_and_(min-width:560px)]:'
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

  // Tab from the track or the strip reaches the slide on screen, not slide 1.
  it('lets Tab reach only the buttons of the slide on screen', () => {
    renderDeck({ startIndex: 1 })
    expect(within(slide(2)).getByRole('button', { name: 'View more about Switchboard' })).not.toHaveAttribute('tabindex')
    expect(within(slide(1)).getByRole('button', { name: 'View more about Flinki' })).toHaveAttribute('tabindex', '-1')
    expect(within(slide(1)).getByRole('link', { name: /Visit site for Flinki/ })).toHaveAttribute('tabindex', '-1')
    expect(within(slide(3)).getByRole('button', { name: 'View more about CADpractice' })).toHaveAttribute('tabindex', '-1')
  })

  it('moves the Tab stop along as the deck moves', async () => {
    renderDeck()
    expect(within(slide(1)).getByRole('link', { name: /Visit site for Flinki/ })).not.toHaveAttribute('tabindex')
    act(() => {
      Object.defineProperty(track(), 'scrollLeft', { configurable: true, writable: true, value: SLIDE_WIDTH })
      fireEvent.scroll(track())
    })
    await waitFor(() => expect(within(slide(2)).getByRole('button', { name: 'View more about Switchboard' })).not.toHaveAttribute('tabindex'))
    expect(within(slide(1)).getByRole('link', { name: /Visit site for Flinki/ })).toHaveAttribute('tabindex', '-1')
    expect(within(slide(1)).getByTestId('slide-text')).toHaveAttribute('tabindex', '-1')
    expect(within(slide(2)).getByTestId('slide-text')).not.toHaveAttribute('tabindex')
  })

  // Chromium lets Tab reach a scrolling box with nothing focusable inside, and the
  // buttons of slides off screen are out of the Tab order, so their text blocks
  // took Tab instead, even when they overflowed by a fraction of a pixel.
  it('keeps the text blocks of slides off screen out of the Tab order', () => {
    renderDeck({ startIndex: 1 })
    expect(within(slide(2)).getByTestId('slide-text')).not.toHaveAttribute('tabindex')
    expect(within(slide(1)).getByTestId('slide-text')).toHaveAttribute('tabindex', '-1')
    expect(within(slide(3)).getByTestId('slide-text')).toHaveAttribute('tabindex', '-1')
  })

  // tabindex -1 still lets a press focus the block. Past halfway through a glide, a
  // press on the outgoing slide's text focused it and pulled the deck back to it.
  it('keeps a press on the text of a slide off screen from focusing it', () => {
    renderDeck({ startIndex: 1 })
    expect(fireEvent.mouseDown(within(slide(1)).getByTestId('slide-text'))).toBe(false)
    expect(fireEvent.mouseDown(within(slide(3)).getByTestId('slide-text'))).toBe(false)
    expect(fireEvent.mouseDown(within(slide(2)).getByTestId('slide-text'))).toBe(true)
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

  // Mid-swipe the hidden stage follows its cell past the screen's right edge; an
  // invisible box still widens the page, so the deck clips sideways. Clip, not
  // hidden: it adds no scroll container.
  it('keeps the live stage from widening the page while it follows a cell off screen', () => {
    renderDeck()
    expect(screen.getByRole('region', { name: 'Featured projects' })).toHaveClass('overflow-x-clip')
  })

  // jsdom lays nothing out, so these pin the flex settings a browser sizes with.
  // A fixed floor (120px up to 700px tall) left a band just above 520px, where the box comes
  // back: at 360x520 the longest slides needed 17px more than it left, and View more was cut.
  // The box now gives way as far as the text needs, at every height. At a 64px floor a
  // 280px-wide phone (a folded Galaxy Fold) still had 1 to 7px too little at 520 and 701 tall.
  it('lets the device box give way as far as the text needs, at every height', () => {
    renderDeck()
    const cell = within(slide(1)).getByTestId('device-cell')
    expect(cell).toHaveClass('shrink-[100]', 'min-h-12')
    expect(cell).not.toHaveClass('min-h-[152px]')
    expect(cell).not.toHaveClass('[@media(max-height:700px)]:min-h-[120px]')
    expect(cell).not.toHaveClass('flex-none')
  })

  // When the text shrank too (1 part to the box's 100) it ended a fraction of a pixel
  // short. Only the box shrinks; the text is capped at what the box leaves at its 48px
  // floor, which only enlarged text reaches.
  it('lets only the device box shrink, so the text never ends a fraction of a pixel short', () => {
    renderDeck()
    const text = within(slide(1)).getByTestId('slide-text')
    expect(text).toHaveClass('flex-[1_0_auto]', 'max-h-[calc(100%-48px)]', '[@media(max-height:519px)]:max-h-full')
    expect(text).not.toHaveClass('max-h-[calc(100%-152px)]')
    expect(text).not.toHaveClass('[@media(min-height:520px)_and_(max-height:700px)]:max-h-[calc(100%-120px)]')
    expect(text).not.toHaveClass('flex-auto')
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

  // Tailwind emits the 619px rule before the 700px one, so an open-ended 700px
  // rule would win on every short screen and the box would never reach 120px.
  it('keeps the 700px-tall step from overriding the shorter one', () => {
    renderDeck()
    const cell = within(slide(1)).getByTestId('device-cell')
    expect(cell.className).toContain('[@media(min-height:620px)_and_(max-height:700px)]:h-[clamp(152px,calc(100svh-483px),332px)]')
    expect(cell.className).not.toContain('[@media(max-height:700px)]:h-')
  })

  it('switches the text to two columns on short, wide screens', () => {
    const media = mockMediaQueries({ [SHORT_WIDE_QUERY]: true, [SHORT_SCREEN_QUERY]: true })
    try {
      renderDeck()
      expect(within(slide(1)).getByRole('article')).toHaveAttribute('data-layout', 'slide-wide')
    } finally {
      media.restore()
    }
  })

  // Held sideways, the two rows of controls took 102px of a 300px-tall screen, and titles
  // and taglines were cut off. There the controls share one row, and the text gets 44px back.
  it('puts the controls on one row on phones held sideways, and gives the text the room', () => {
    renderDeck()
    const previous = screen.getByRole('button', { name: 'Previous project' })
    const strip = previous.parentElement?.parentElement as HTMLElement
    expect(strip).toHaveClass('flex-col', `${SIDEWAYS}flex-row`, `${SIDEWAYS}items-center`, `${SIDEWAYS}gap-2`)
    expect(previous.parentElement).toHaveClass('flex-none')
    expect(screen.getByRole('button', { name: /^Next:/ }).parentElement).toHaveClass(`${SIDEWAYS}min-w-0`, `${SIDEWAYS}flex-1`)
    expect(slide(1)).toHaveClass('pb-[106px]', `${SIDEWAYS}pb-[62px]`)
  })

  // A sideways slide's text can still be taller than its block. index.css fades the text
  // column out at the bottom while more of it is below, so no line is cut off at the edge.
  it('marks the text block for the fade at its bottom edge', () => {
    renderDeck()
    expect(within(slide(1)).getByTestId('slide-text')).toHaveClass('deck-text')
  })

  // Four chips take two rows on a phone, which a 664px-tall screen has no room for.
  it('keeps QA chips to one row on phones 700px tall or less', () => {
    const media = mockMediaQueries({ '(max-height: 700px)': true })
    try {
      renderDeck()
      expect(within(slide(2)).getByText('+2 more')).toBeInTheDocument()
    } finally {
      media.restore()
    }
  })

  it('shows all four QA chips on taller phones', () => {
    renderDeck()
    expect(within(slide(2)).queryByText(/^\+\d+ more$/)).toBeNull()
  })

  it('shows four logos on phones narrower than 360px, so the stack keeps to one row', () => {
    const media = mockMediaQueries({ [NARROW_QUERY]: true })
    try {
      const wide = { ...ENGINEERING_PROJECT, techStack: ['Flutter', 'Dart', 'React', 'Node.js', 'TypeScript', 'Mapbox'] }
      const projects = [wide, ...PROJECTS.slice(1)]
      render(<SwipeDeck projects={projects} slides={SLIDES} theme="dark" startIndex={0} onActiveChange={vi.fn()} onOpenDetails={vi.fn()} />)
      expect(within(within(slide(1)).getByRole('article')).getAllByRole('img')).toHaveLength(4)
      expect(within(slide(1)).getByText('+2 more')).toBeInTheDocument()
    } finally {
      media.restore()
    }
  })

  // The longest slide at 360px wide (Talent Management System) needs a 625px-tall
  // phone for its stack, even with the device box at its 120px floor.
  it('counts phones under 640px tall as too short for the stack', () => {
    expect(VERY_SHORT_QUERY).toBe('(max-height: 639px)')
  })

  // A sideways phone 360px tall was a pixel short on three slides.
  it('trims the space above the text on screens 400px tall or less', () => {
    renderDeck()
    const text = within(slide(1)).getByTestId('slide-text')
    expect(text).toHaveClass('[@media(min-height:401px)_and_(max-height:700px)]:pt-3', '[@media(max-height:400px)]:pt-2')
    expect(text).not.toHaveClass('[@media(max-height:700px)]:pt-3')
  })

  // An iPhone SE's deck is 548px tall: the stack below the buttons was cut off by
  // 15 to 77px. Without it the buttons end the slide; View more still lists the stack.
  it('leaves the stack out on phones under 640px tall, where it would be cut off', () => {
    const media = mockMediaQueries({ [VERY_SHORT_QUERY]: true, [SHORT_SCREEN_QUERY]: true })
    try {
      renderDeck()
      const article = within(slide(1)).getByRole('article')
      expect(within(article).queryByRole('list', { name: 'Tech stack' })).toBeNull()
      expect(within(article).getByRole('button', { name: 'View more about Flinki' })).toBeInTheDocument()
    } finally {
      media.restore()
    }
  })

  // Phones held sideways are all under 640px tall. With the stack, the buttons
  // ended 20px under the controls at 640x300 (browser bars showing), 6px at
  // 560x380 and 15px at 600x360, and 640x360 had no pixel to spare.
  it('leaves the stack out on phones held sideways too', () => {
    const media = mockMediaQueries({ [SHORT_WIDE_QUERY]: true, [VERY_SHORT_QUERY]: true, [SHORT_SCREEN_QUERY]: true })
    try {
      renderDeck()
      const article = within(slide(1)).getByRole('article')
      expect(article).toHaveAttribute('data-layout', 'slide-wide')
      expect(within(article).queryByRole('list', { name: 'Tech stack' })).toBeNull()
      expect(within(article).getByRole('button', { name: 'View more about Flinki' })).toBeInTheDocument()
    } finally {
      media.restore()
    }
  })

  it('keeps the stack above the buttons on taller phones', () => {
    renderDeck()
    const article = within(slide(1)).getByRole('article')
    const button = within(article).getByRole('button', { name: 'View more about Flinki' })
    const logo = within(article).getAllByRole('img')[0]
    expect(button.compareDocumentPosition(logo) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
  })

  it('opens the details of the project asked for', () => {
    const { onOpenDetails } = renderDeck()
    fireEvent.click(within(slide(2)).getByRole('button', { name: 'View more about Switchboard' }))
    expect(onOpenDetails).toHaveBeenCalledWith(PROJECTS[1])
  })
})
