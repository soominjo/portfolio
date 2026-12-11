import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Project } from '../../../../shared/types/project'
import { intersection, reducedMotion } from '../../test/controls'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { toDeviceSlide } from './deviceSlides'
import { ENGINEERING_PROJECT, QA_PROJECT, mockMediaQueries } from './testProjects'
import { DESKTOP_ROWS_QUERY, ZigzagList } from './ZigzagList'

interface LiveProps {
  target: HTMLElement | null
  standby?: HTMLElement | null
  activeIndex: number
  slides: readonly DeviceSlide[]
}
const live = vi.hoisted(() => ({ props: null as LiveProps | null }))

// The real live stage needs WebGL; this stand-in records what it was given.
vi.mock('./LiveStage', () => ({
  LiveStage: (props: LiveProps) => {
    live.props = props
    return <div data-testid="live-stage" />
  },
}))

const PROJECTS: Project[] = [
  { ...ENGINEERING_PROJECT, devicesImageUrl: '/projects/devices/flinki.webp' },
  { ...QA_PROJECT, id: 'switchboard', title: 'Switchboard', devices: 'pc+phone', devicesImageUrl: '/projects/devices/switchboard.webp' },
  { ...QA_PROJECT, id: 'cadpractice', title: 'CADpractice', devices: 'laptop+phone', devicesImageUrl: '/projects/devices/cadpractice.webp' },
]
const SLIDES = PROJECTS.map((project, index) => toDeviceSlide(project, index, { mirrored: index % 2 === 1 }))

function renderList(overrides: { onActiveChange?: (index: number) => void; onOpenDetails?: (project: Project) => void } = {}) {
  return render(
    <ZigzagList
      projects={PROJECTS}
      slides={SLIDES}
      theme="dark"
      startIndex={0}
      onActiveChange={overrides.onActiveChange ?? vi.fn()}
      onOpenDetails={overrides.onOpenDetails ?? vi.fn()}
    />,
  )
}

function row(id: string): HTMLElement {
  return document.getElementById(`project-row-${id}`) as HTMLElement
}

describe('ZigzagList', () => {
  afterEach(() => {
    live.props = null
  })

  it('lists every project in order, as articles in one list', () => {
    renderList()
    const list = screen.getByRole('list', { name: 'Projects' })
    expect(within(list).getAllByRole('article').map((article) => within(article).getByRole('heading', { level: 3 }).textContent)).toEqual([
      'Flinki',
      'Switchboard',
      'CADpractice',
    ])
  })

  it('swaps sides on every row', () => {
    renderList()
    expect(['flinki', 'switchboard', 'cadpractice'].map((id) => row(id).dataset.textSide)).toEqual(['left', 'right', 'left'])
  })

  it('uses the row panel from 1024px and the wide panel below', () => {
    const media = mockMediaQueries({ [DESKTOP_ROWS_QUERY]: true })
    try {
      const { unmount } = renderList()
      expect(screen.getAllByRole('article')[0]).toHaveAttribute('data-layout', 'row')
      unmount()
      media.change({ [DESKTOP_ROWS_QUERY]: false })
      renderList()
      expect(screen.getAllByRole('article')[0]).toHaveAttribute('data-layout', 'wide')
    } finally {
      media.restore()
    }
  })

  it('puts the live stage on the row crossing the middle of the screen', async () => {
    intersection.byId = { 'project-row-cadpractice': true }
    const onActiveChange = vi.fn()
    renderList({ onActiveChange })
    await waitFor(() => expect(live.props?.activeIndex).toBe(2))
    expect(live.props?.target).toBe(within(row('cadpractice')).getByTestId('device-cell'))
    // The report runs in an effect after the render above, so it is awaited too.
    await waitFor(() => expect(onActiveChange).toHaveBeenCalledWith(2))
  })

  it('gives the live stage no cell until a row crosses the middle, so landing partway down never shows project 1', async () => {
    renderList()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(live.props?.target).toBeNull()
  })

  // Every cell is the same size, so the canvas is sized once, before any row takes it.
  it('gives the live stage the first cell to take its size from while no row is active', async () => {
    renderList()
    await waitFor(() => expect(live.props?.standby).toBe(within(row('flinki')).getByTestId('device-cell')))
  })

  it('hands the live stage the slides it was given, mirrored rows included', () => {
    renderList()
    expect(live.props?.slides.map((slide) => slide.mirrored)).toEqual([false, true, false])
  })

  it('shows a still in every cell, mirrored on rows with the devices on the left', () => {
    renderList()
    expect(within(row('flinki')).getByAltText('Flinki on a laptop and a phone')).toHaveAttribute('src', '/projects/devices/flinki.webp')
    expect(within(row('switchboard')).getByAltText('Switchboard on a desktop and a phone')).toHaveAttribute('src', '/projects/devices/switchboard-mirrored.webp')
  })

  // framer's reducedMotion="user" drops the rise but keeps the fade; rows must appear at once.
  it('shows rows at once under reduced motion, with no fade', () => {
    reducedMotion.value = true
    renderList()
    for (const item of screen.getAllByRole('listitem').filter((li) => li.id.startsWith('project-row-'))) {
      expect(item.style.opacity).not.toBe('0')
    }
  })

  it('fades rows up otherwise', () => {
    renderList()
    const first = screen.getAllByRole('listitem').find((li) => li.id.startsWith('project-row-')) as HTMLElement
    expect(first.style.opacity).toBe('0')
  })

  it('keeps every project reachable by keyboard in reading order', () => {
    renderList()
    const buttons = screen.getAllByRole('button', { name: /^View more about/ })
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'View more about Flinki',
      'View more about Switchboard',
      'View more about CADpractice',
    ])
  })

  it('opens the details of the project asked for', () => {
    const onOpenDetails = vi.fn()
    renderList({ onOpenDetails })
    fireEvent.click(screen.getByRole('button', { name: 'View more about Switchboard' }))
    expect(onOpenDetails).toHaveBeenCalledWith(PROJECTS[1])
  })
})
