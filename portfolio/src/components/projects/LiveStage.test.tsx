import { act, render, screen, waitFor } from '@testing-library/react'
import { useRef, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { LiveStage } from './LiveStage'

const stage = vi.hoisted(() => ({ props: null as { slides: DeviceSlide[]; activeIndex: number; fallback: ReactNode } | null }))

// The real stage needs WebGL; this stand-in records what it was given.
vi.mock('../three/devices/DeviceStage', () => ({
  default: (props: { slides: DeviceSlide[]; activeIndex: number; fallback: ReactNode }) => {
    stage.props = props
    return <div data-testid="device-stage" />
  },
}))

const backdrop = vi.hoisted(() => ({ props: null as { projectId: string | undefined; theme: string } | null }))

// The real backdrop needs a 2D canvas; this stand-in records what it was given.
vi.mock('./backdrops/ProjectBackdrop', () => ({
  ProjectBackdrop: (props: { projectId: string | undefined; theme: string }) => {
    backdrop.props = props
    return <div data-testid="project-backdrop" />
  },
}))

function slide(id: string): DeviceSlide {
  return { id, label: id, devices: 'laptop+phone', desktopUrl: null, tabletUrl: null, mobileUrl: null, stillUrl: null, finish: 'silver', desktopFocusX: 0.5 }
}

const SLIDES = [slide('flinki'), slide('switchboard')]

function boxAt(element: HTMLElement, left: number, top: number, width: number, height: number) {
  element.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) })
}

interface HarnessProps {
  readonly targetId: string | null
  readonly standbyId?: string
  readonly hidden?: boolean
  readonly activeIndex?: number
}

/** A container with two cells; the live stage sits over the one named by targetId. */
function Harness({ targetId, standbyId, hidden, activeIndex = 0 }: HarnessProps) {
  const container = useRef<HTMLDivElement>(null)
  const target = targetId ? document.getElementById(targetId) : null
  const standby = standbyId ? document.getElementById(standbyId) : null
  return (
    <div ref={container} data-testid="container">
      <LiveStage container={container} target={target} standby={standby} slides={SLIDES} activeIndex={activeIndex} theme="dark" hidden={hidden} />
    </div>
  )
}

function cell(id: string, left: number, top: number) {
  const element = document.createElement('div')
  element.id = id
  document.body.append(element)
  boxAt(element, left, top, 500, 500)
  return element
}

function nextFrame() {
  return act(() => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined))))
}

describe('LiveStage', () => {
  it('sizes and positions itself over the target cell', async () => {
    cell('cell-a', 700, 300)
    const { rerender } = render(<Harness targetId={null} />)
    boxAt(screen.getByTestId('container'), 100, 100, 1200, 4000)
    rerender(<Harness targetId="cell-a" />)
    await nextFrame()
    const root = screen.getByTestId('live-stage')
    expect(root.style.left).toBe('600px')
    expect(root.style.top).toBe('200px')
    expect(root.style.width).toBe('500px')
    expect(root.style.height).toBe('500px')
  })

  // A zigzag row fades up 28px as it enters view; a transform fires no resize,
  // so the stage has to follow the cell until it comes to rest.
  it('follows its cell while the cell moves into place', async () => {
    const moving = cell('cell-moving', 700, 328)
    const { rerender } = render(<Harness targetId={null} />)
    boxAt(screen.getByTestId('container'), 100, 100, 1200, 4000)
    rerender(<Harness targetId="cell-moving" />)
    await nextFrame()
    expect(screen.getByTestId('live-stage').style.top).toBe('228px')

    boxAt(moving, 700, 300, 500, 500)
    await waitFor(() => expect(screen.getByTestId('live-stage').style.top).toBe('200px'))
  })

  it('stays hidden until it has a target', () => {
    render(<Harness targetId={null} />)
    expect(screen.getByTestId('live-stage')).toHaveAttribute('data-settled', 'false')
    expect(screen.getByTestId('live-stage')).toHaveClass('opacity-0')
  })

  it('stays hidden until it has moved to a new target', async () => {
    cell('cell-b', 700, 300)
    cell('cell-c', 700, 1300)
    const { rerender } = render(<Harness targetId="cell-b" />)
    boxAt(screen.getByTestId('container'), 100, 100, 1200, 4000)
    rerender(<Harness targetId="cell-b" />)
    await waitFor(() => expect(screen.getByTestId('live-stage')).toHaveAttribute('data-settled', 'true'))

    rerender(<Harness targetId="cell-c" activeIndex={1} />)
    expect(screen.getByTestId('live-stage')).toHaveAttribute('data-settled', 'false')
    expect(screen.getByTestId('live-stage')).toHaveClass('opacity-0')
    await waitFor(() => expect(screen.getByTestId('live-stage')).toHaveAttribute('data-settled', 'true'))
    expect(screen.getByTestId('live-stage').style.top).toBe('1200px')
  })

  // Sizing the 3D canvas the first time costs ~140 ms at 1440 wide; a stage
  // that waited for the first row to cross the middle paid it mid-scroll.
  it('takes the standby cell\'s size, parked out of view, until it has a target', async () => {
    cell('cell-standby', 700, 300)
    const { rerender } = render(<Harness targetId={null} standbyId="cell-standby" />)
    boxAt(screen.getByTestId('container'), 100, 100, 1200, 4000)
    rerender(<Harness targetId={null} standbyId="cell-standby" />)
    await nextFrame()
    const root = screen.getByTestId('live-stage')
    expect(root.style.width).toBe('500px')
    expect(root.style.height).toBe('500px')
    expect(Number.parseFloat(root.style.top)).toBeLessThan(-10_000)
    expect(root).toHaveClass('opacity-0')
    expect(root).toHaveAttribute('data-settled', 'false')
  })

  it('keeps its size while it moves to a new target, so the canvas is not sized again', async () => {
    cell('cell-g', 700, 300)
    cell('cell-h', 700, 1300)
    const { rerender } = render(<Harness targetId="cell-g" />)
    boxAt(screen.getByTestId('container'), 100, 100, 1200, 4000)
    rerender(<Harness targetId="cell-g" />)
    await waitFor(() => expect(screen.getByTestId('live-stage')).toHaveAttribute('data-settled', 'true'))

    rerender(<Harness targetId="cell-h" activeIndex={1} />)
    const root = screen.getByTestId('live-stage')
    expect(root).toHaveClass('opacity-0')
    expect(root.style.width).toBe('500px')
    expect(root.style.height).toBe('500px')
  })

  it('hides while hidden is true', async () => {
    cell('cell-d', 700, 300)
    render(<Harness targetId="cell-d" hidden />)
    await nextFrame()
    expect(screen.getByTestId('live-stage')).toHaveClass('opacity-0')
  })

  // A fade-out would leave the pair hanging over a still that has already moved away.
  it('hides at once, and fades only when it comes back', async () => {
    cell('cell-fade', 700, 300)
    const { rerender } = render(<Harness targetId="cell-fade" />)
    boxAt(screen.getByTestId('container'), 100, 100, 1200, 4000)
    rerender(<Harness targetId="cell-fade" />)
    await waitFor(() => expect(screen.getByTestId('live-stage')).toHaveAttribute('data-settled', 'true'))
    expect(screen.getByTestId('live-stage')).toHaveClass('transition-opacity')

    rerender(<Harness targetId="cell-fade" hidden />)
    expect(screen.getByTestId('live-stage')).toHaveClass('opacity-0', 'transition-none')
  })

  it('shows only once its cell has come to rest', async () => {
    const moving = cell('cell-rest', 700, 328)
    const { rerender } = render(<Harness targetId={null} />)
    boxAt(screen.getByTestId('container'), 100, 100, 1200, 4000)
    let top = 328
    moving.getBoundingClientRect = () => {
      top = Math.max(300, top - 7)
      return { left: 700, top, width: 500, height: 500, right: 1200, bottom: top + 500, x: 700, y: top, toJSON: () => ({}) }
    }
    rerender(<Harness targetId="cell-rest" />)
    await nextFrame()
    expect(screen.getByTestId('live-stage')).toHaveAttribute('data-settled', 'false')
    await waitFor(() => expect(screen.getByTestId('live-stage')).toHaveAttribute('data-settled', 'true'))
    expect(screen.getByTestId('live-stage').style.top).toBe('200px')
  })

  // A finger held mid-swipe outlasts the stage's follow; it measures again once the deck settles.
  it('measures again when it stops being hidden', async () => {
    const swiped = cell('cell-swiped', 700, 300)
    const { rerender } = render(<Harness targetId={null} />)
    boxAt(screen.getByTestId('container'), 100, 100, 1200, 4000)
    rerender(<Harness targetId="cell-swiped" />)
    await waitFor(() => expect(screen.getByTestId('live-stage')).toHaveAttribute('data-settled', 'true'))
    await act(() => new Promise((resolve) => setTimeout(resolve, 1100)))

    boxAt(swiped, 400, 300, 500, 500)
    rerender(<Harness targetId="cell-swiped" hidden />)
    rerender(<Harness targetId="cell-swiped" />)
    await waitFor(() => expect(screen.getByTestId('live-stage').style.left).toBe('300px'))
  })

  it('gives DeviceStage the slides and active index, and no fallback', async () => {
    cell('cell-e', 0, 0)
    render(<Harness targetId="cell-e" activeIndex={1} />)
    await screen.findByTestId('device-stage')
    expect(stage.props?.slides.map((s) => s.id)).toEqual(['flinki', 'switchboard'])
    expect(stage.props?.activeIndex).toBe(1)
    expect(stage.props?.fallback).toBeNull()
  })

  it('passes the active project to the backdrop with the theme', async () => {
    cell('cell-f', 0, 0)
    render(<Harness targetId="cell-f" activeIndex={1} />)
    await screen.findByTestId('project-backdrop')
    expect(backdrop.props).toMatchObject({ projectId: 'switchboard', theme: 'dark' })
  })

  it('is decorative: hidden from screen readers and click-through', () => {
    render(<Harness targetId={null} />)
    const root = screen.getByTestId('live-stage')
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root).toHaveClass('pointer-events-none')
  })
})
