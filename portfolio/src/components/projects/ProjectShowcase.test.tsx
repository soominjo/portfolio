import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Project } from '../../../../shared/types/project'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { ProjectShowcase } from './ProjectShowcase'
import { ENGINEERING_PROJECT, QA_PROJECT, installDialogPolyfill, mockMediaQueries } from './testProjects'
import { DESKTOP_ROWS_QUERY, TWO_COLUMN_QUERY } from './ZigzagList'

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
const SHOWCASE_TITLES = ['Commission Monitoring System', 'Flinki', 'Talent Management System', 'Mythica', 'Reviva']

const DESKTOP = { [TWO_COLUMN_QUERY]: true, [DESKTOP_ROWS_QUERY]: true }
const PHONE = {}

let media: ReturnType<typeof mockMediaQueries>

describe('ProjectShowcase', () => {
  beforeAll(() => {
    installDialogPolyfill()
  })

  beforeEach(() => {
    stage.props = null
  })

  afterEach(() => media.restore())

  it('shows the one list at every width', () => {
    media = mockMediaQueries(DESKTOP)
    const { unmount } = render(<ProjectShowcase projects={PROJECTS} />)
    expect(screen.getByRole('list', { name: 'Projects' })).toBeInTheDocument()
    unmount()

    media.change(PHONE)
    render(<ProjectShowcase projects={PROJECTS} />)
    expect(screen.getByRole('list', { name: 'Projects' })).toBeInTheDocument()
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
    expect(stage.props?.slides.map((slide) => slide.id)).toEqual(['commission-monitoring-system', 'flinki', 'tms', 'mythica', 'reviva'])
    expect(stage.props?.slides.map((slide) => slide.finish)).toEqual(['silver', 'black', 'white', 'silver', 'black'])
  })

  it('mirrors the pair on every second row', async () => {
    media = mockMediaQueries(DESKTOP)
    render(<ProjectShowcase projects={PROJECTS} />)
    await screen.findByTestId('device-stage')
    expect(stage.props?.slides.map((slide) => slide.mirrored)).toEqual([false, true, false, true, false])
  })

  it('renders one live stage only', async () => {
    media = mockMediaQueries(DESKTOP)
    render(<ProjectShowcase projects={PROJECTS} />)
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
