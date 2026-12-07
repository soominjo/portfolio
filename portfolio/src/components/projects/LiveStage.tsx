import { useReducedMotion } from 'framer-motion'
import { lazy, Suspense, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { Theme } from '../../hooks/useTheme'
import { DecorativeBoundary } from '../DecorativeBoundary'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { placeOver, type StageBox } from './stageBox'

// How long the stage keeps following its cell after a move or a resize. A
// zigzag row's fade-up (0.7s) is a transform, which fires no resize.
const FOLLOW_MS = 1000

const sameBox = (a: StageBox, b: StageBox) => a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height

// three.js is heavy, so the devices arrive in their own chunk.
const DeviceStage = lazy(() => import('../three/devices/DeviceStage'))
// The backdrop scenes are decorative too; the cells' glows show until they load.
const ProjectBackdrop = lazy(() => import('./backdrops/ProjectBackdrop').then((module) => ({ default: module.ProjectBackdrop })))

interface LiveStageProps {
  /** The positioned element the stage is placed inside. */
  readonly container: RefObject<HTMLElement | null>
  /** The active project's device cell, or null while there is none yet. */
  readonly target: HTMLElement | null
  readonly slides: readonly DeviceSlide[]
  readonly activeIndex: number
  readonly theme: Theme
  /** True while the stage must not show, e.g. while the phone deck is mid-swipe. */
  readonly hidden?: boolean
}

/**
 * The one live view of the showcase: the animated backdrop and the 3D devices
 * of the active project, laid over its device cell. It hides while it moves to
 * a new cell and shows again once it is in place, so a pair never appears in
 * another project's cell. Without WebGL it draws nothing; the cells already
 * show their stills.
 */
export function LiveStage({ container, target, slides, activeIndex, theme, hidden = false }: LiveStageProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  // Where the stage sits, which cell that box was measured from, and whether
  // the cell had stopped moving (two frames alike).
  const [placement, setPlacement] = useState<{ box: StageBox; cell: HTMLElement; still: boolean } | null>(null)
  const reduceMotion = useReducedMotion() ?? false

  // Measured from the next frame, once the new cell has laid out, and on every
  // frame for a second after that, after the container or the cell resizes,
  // and after each hide (the deck settling), so the stage keeps up with a cell
  // still moving into place. The container is read in the frame, not here: on
  // the first mount a parent's ref attaches after this effect runs.
  useLayoutEffect(() => {
    if (!target) return undefined
    let observer: ResizeObserver | null = null
    let frame = 0
    let followUntil = 0
    let last: StageBox | null = null
    let still = false
    const measure = () => {
      const host = container.current
      if (!host) return
      const box = placeOver(host.getBoundingClientRect(), target.getBoundingClientRect())
      const unchanged = last !== null && sameBox(box, last)
      if (!unchanged || !still) {
        still = unchanged
        last = box
        setPlacement({ box, cell: target, still })
      }
      if (performance.now() < followUntil) frame = requestAnimationFrame(measure)
      if (observer || typeof ResizeObserver !== 'function') return
      observer = new ResizeObserver(follow)
      observer.observe(host)
      observer.observe(target)
    }
    const follow = () => {
      followUntil = performance.now() + FOLLOW_MS
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    follow()
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
    }
  }, [container, target, hidden])

  // A box measured for another cell doesn't count: the stage stays hidden
  // until it has moved, and until its cell has come to rest.
  const ours = target !== null && placement?.cell === target
  const box = ours ? placement.box : null
  const placed = ours && placement.still
  const showing = placed && !hidden

  return (
    <div
      ref={rootRef}
      data-testid="live-stage"
      data-settled={placed}
      aria-hidden="true"
      className={`pointer-events-none absolute z-[1] overflow-hidden rounded-2xl ${showing ? 'opacity-100 transition-opacity duration-200 motion-reduce:transition-none' : 'opacity-0 transition-none'}`}
      style={box ?? { left: 0, top: 0, width: 0, height: 0 }}
    >
      <DecorativeBoundary>
        <Suspense fallback={null}>
          <ProjectBackdrop projectId={slides[activeIndex]?.id} theme={theme} reduceMotion={reduceMotion} cellRef={rootRef} />
        </Suspense>
      </DecorativeBoundary>
      <DecorativeBoundary>
        <Suspense fallback={null}>
          <DeviceStage slides={slides} activeIndex={activeIndex} fallback={null} className="absolute inset-0" />
        </Suspense>
      </DecorativeBoundary>
    </div>
  )
}
