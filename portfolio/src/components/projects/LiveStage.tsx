import { useReducedMotion } from 'framer-motion'
import { lazy, Suspense, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { Theme } from '../../hooks/useTheme'
import { DecorativeBoundary } from '../DecorativeBoundary'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { placeOver, type StageBox } from './stageBox'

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
  // Where the stage sits, and which cell that box was measured from.
  const [placement, setPlacement] = useState<{ box: StageBox; cell: HTMLElement } | null>(null)
  const reduceMotion = useReducedMotion() ?? false

  // Measured on the next frame, once the new cell has laid out, and again
  // whenever the container or the cell resizes. The container is read in the
  // frame, not here: on the first mount a parent's ref attaches after this
  // effect runs.
  useLayoutEffect(() => {
    if (!target) return undefined
    let observer: ResizeObserver | null = null
    const measure = () => {
      const host = container.current
      if (!host) return
      setPlacement({ box: placeOver(host.getBoundingClientRect(), target.getBoundingClientRect()), cell: target })
      if (observer || typeof ResizeObserver !== 'function') return
      observer = new ResizeObserver(measure)
      observer.observe(host)
      observer.observe(target)
    }
    const frame = requestAnimationFrame(measure)
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
    }
  }, [container, target])

  // A box measured for another cell doesn't count: the stage stays hidden until it has moved.
  const placed = target !== null && placement?.cell === target
  const box = placed ? placement.box : null
  const showing = placed && !hidden

  return (
    <div
      ref={rootRef}
      data-testid="live-stage"
      data-settled={placed}
      aria-hidden="true"
      className={`pointer-events-none absolute z-[1] overflow-hidden rounded-2xl transition-opacity duration-200 motion-reduce:transition-none ${showing ? 'opacity-100' : 'opacity-0'}`}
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
