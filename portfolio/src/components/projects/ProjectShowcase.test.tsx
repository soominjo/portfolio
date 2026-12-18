import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import type { Project } from '../../../../shared/types/project'
import { intersection } from '../../test/controls'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { ProjectShowcase, ZIGZAG_QUERY } from './ProjectShowcase'
import { ENGINEERING_PROJECT, QA_PROJECT, installDialogPolyfill, mockMediaQueries } from './testProjects'
import { DESKTOP_ROWS_QUERY } from './ZigzagList'

const stage = vi.hoisted(() => ({ props: null as { slides: DeviceSlide[]; activeIndex: number } | null }))

// The real stage needs WebGL; this stand-in records what it was given.
vi.mock('../three/devices/DeviceStage', () => ({
  default: (props: { slides: DeviceSlide[]; activeIndex: number }) => {
    stage.props = props
    return <div data-testid="device-stage" />
  },
}))

// The real backdrop needs a 2D canvas.
vi.mock('./backdrops/ProjectBackdrop', () => ({
  ProjectBackdrop: () => <div data-testid="project-backdrop" />,
}))

const CMS: Project = { ...ENGINEERING_PROJECT, id: 'commission-monitoring-system', title: 'Commission Monitoring System', devices: 'laptop+tablet', order: 2 }
const TMS: Project = { ...QA_PROJECT, id: 'tms', title: 'Talent Management System', order: 3 }
const MYTHICA: Project = { ...QA_PROJECT, id: 'mythica', title: 'Mythica', order: 4 }
// Deliberately shuffled: the showcase orders them itself.
const PROJECTS = [QA_PROJECT, CMS, MYTHICA, ENGINEERING_PROJECT, TMS]
const SHOWCASE_TITLES = ['Flinki', 'Commission Monitoring System', 'Talent Management System', 'Mythica', 'Reviva']

const DESKTOP = { [ZIGZAG_QUERY]: true, [DESKTOP_ROWS_QUERY]: true }
const PHONE = {}
const SLIDE_WIDTH = 390

const scrollTo: Mock = vi.fn()
const originalScrollTo = HTMLElement.prototype.scrollTo
const originalScrollIntoView = Element.prototype.scrollIntoView
const offsetLeft = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft')

let media: ReturnType<typeof mockMediaQueries>

function deck(): HTMLElement | null {
  return screen.queryByRole('region', { name: 'Featured projects' })
}

function zigzag(): HTMLElement | null {
  return screen.queryByRole('list', { name: 'Projects' })
}

describe('ProjectShowcase', () => {
  beforeAll(() => {
    installDialogPolyfill()
    HTMLElement.prototype.scrollTo = scrollTo as unknown as typeof HTMLElement.prototype.scrollTo
    Element.prototype.scrollIntoView = vi.fn()
    // jsdom lays nothing out; each deck slide rests one width further along.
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
    Element.prototype.scrollIntoView = originalScrollIntoView
    if (offsetLeft) Object.defineProperty(HTMLElement.prototype, 'offsetLeft', offsetLeft)
  })

  beforeEach(() => {
    scrollTo.mockClear()
    stage.props = null
  })

  afterEach(() => media.restore())

  it('shows the zigzag list from 720px and the swipe deck below', () => {
    media = mockMediaQueries(DESKTOP)
    const { unmount } = render(<ProjectShowcase projects={PROJECTS} />)
    expect(zigzag()).toBeInTheDocument()
    expect(deck()).not.toBeInTheDocument()
    unmount()

    media.change(PHONE)
    render(<ProjectShowcase projects={PROJECTS} />)
    expect(deck()).toBeInTheDocument()
    expect(zigzag()).not.toBeInTheDocument()
  })

  it('orders projects by the showcase list', () => {
    media = mockMediaQueries(DESKTOP)
    render(<ProjectShowcase projects={PROJECTS} />)
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(SHOWCASE_TITLES)
  })

  it('gives each slide its finish by position', async () => {
    media = mockMediaQueries(DESKTOP)
    render(<ProjectShowcase projects={PROJECTS} />)
    await screen.findByTestId('device-stage')
    expect(stage.props?.slides.map((slide) => slide.id)).toEqual(['flinki', 'commission-monitoring-system', 'tms', 'mythica', 'reviva'])
    expect(stage.props?.slides.map((slide) => slide.finish)).toEqual(['silver', 'black', 'white', 'silver', 'black'])
  })

  it('mirrors the pair on every second zigzag row, and never in the deck', async () => {
    media = mockMediaQueries(DESKTOP)
    render(<ProjectShowcase projects={PROJECTS} />)
    await screen.findByTestId('device-stage')
    expect(stage.props?.slides.map((slide) => slide.mirrored)).toEqual([false, true, false, true, false])

    media.change(PHONE)
    await waitFor(() => expect(deck()).toBeInTheDocument())
    await waitFor(() => expect(stage.props?.slides.map((slide) => slide.mirrored)).toEqual([false, false, false, false, false]))
  })

  it('keeps the project you were on when the layout changes', async () => {
    intersection.byId = { 'project-row-mythica': true }
    media = mockMediaQueries(DESKTOP)
    render(<ProjectShowcase projects={PROJECTS} />)
    await waitFor(() => expect(stage.props?.activeIndex).toBe(3))

    media.change(PHONE)
    await waitFor(() => expect(deck()).toBeInTheDocument())
    expect(scrollTo).toHaveBeenCalledWith({ left: 3 * SLIDE_WIDTH, behavior: 'instant' })
    expect(screen.getByRole('button', { name: 'Next: Reviva' })).toBeInTheDocument()
  })

  // A phone held sideways gets the list; turned upright, the list collapses into
  // one deck and the page would land in the sections below it.
  it('brings the deck into view when the list was on screen as the window narrowed', async () => {
    intersection.byId = { 'project-showcase': true }
    media = mockMediaQueries(DESKTOP)
    render(<ProjectShowcase projects={PROJECTS} />)
    await new Promise((resolve) => setTimeout(resolve, 0))
    const scrollIntoView = vi.mocked(Element.prototype.scrollIntoView)
    scrollIntoView.mockClear()

    media.change(PHONE)
    await waitFor(() => expect(deck()).toBeInTheDocument())
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' })
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(document.getElementById('project-showcase'))
  })

  it('leaves the page where it is when the showcase was off screen as the window narrowed', async () => {
    media = mockMediaQueries(DESKTOP)
    render(<ProjectShowcase projects={PROJECTS} />)
    await new Promise((resolve) => setTimeout(resolve, 0))
    const scrollIntoView = vi.mocked(Element.prototype.scrollIntoView)
    scrollIntoView.mockClear()

    media.change(PHONE)
    await waitFor(() => expect(deck()).toBeInTheDocument())
    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('keeps an open View more dialog open across the change', async () => {
    media = mockMediaQueries(DESKTOP)
    render(<ProjectShowcase projects={PROJECTS} />)
    fireEvent.click(screen.getByRole('button', { name: 'View more about Flinki' }))
    expect(document.querySelector('dialog')?.open).toBe(true)

    media.change(PHONE)
    await waitFor(() => expect(deck()).toBeInTheDocument())
    expect(document.querySelector('dialog')?.open).toBe(true)
    expect(screen.getByRole('heading', { level: 2, name: 'Flinki' })).toBeInTheDocument()
  })

  it('renders one live stage only, in either layout', async () => {
    media = mockMediaQueries(DESKTOP)
    render(<ProjectShowcase projects={PROJECTS} />)
    await screen.findByTestId('device-stage')
    expect(screen.getAllByTestId('live-stage')).toHaveLength(1)
    expect(screen.getAllByTestId('device-stage')).toHaveLength(1)

    media.change(PHONE)
    await waitFor(() => expect(deck()).toBeInTheDocument())
    await screen.findByTestId('device-stage')
    expect(screen.getAllByTestId('live-stage')).toHaveLength(1)
    expect(screen.getAllByTestId('device-stage')).toHaveLength(1)
  })

  it('opens the details dialog from View more on a phone', () => {
    media = mockMediaQueries(PHONE)
    render(<ProjectShowcase projects={PROJECTS} />)
    fireEvent.click(screen.getByRole('button', { name: 'View more about Mythica' }))
    expect(document.querySelector('dialog')?.open).toBe(true)
    expect(screen.getByRole('heading', { level: 2, name: 'Mythica' })).toBeInTheDocument()
  })
})
