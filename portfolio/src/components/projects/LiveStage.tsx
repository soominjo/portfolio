import { useReducedMotion } from 'framer-motion'
import { lazy, Suspense, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { Theme } from '../../hooks/useTheme'
import { DecorativeBoundary } from '../DecorativeBoundary'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { placeOver, type StageBox } from './stageBox'

// How long the stage keeps following its cell after a move or a resize. A
// zigzag row's fade-up (0.7s) is a transform, which fires no resize.
const FOLLOW_MS = 1000

// Where the stage waits, at its standby cell's size, before any cell is
// active: far above the page, so it is out of view and the intro waits too.
const PARKED_TOP = -100_000

// How far the backdrop's canvas reaches past the stage's box on every side; the
// box's rounded clip hides the extra, and the scene draws the same picture.
// Repainting every frame in exactly the 3D canvas's box, under it, the 2D canvas
// made Edge's GPU process reset itself in about a third of phone runs (a
// 200–300ms freeze, every 3D view blanked). Any other box for it stopped that.
const BACKDROP_BLEED = 24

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
  /**
   * A cell whose size the stage takes, parked out of view, while there is no
   * target: the 3D canvas then gets its size and first frame early, not as the
   * first row crosses the middle of the screen.
   */
  readonly standby?: HTMLElement | null
  readonly slides: readonly DeviceSlide[]
  readonly activeIndex: number
  readonly theme: Theme
  /**
   * Told whenever the stage starts or stops showing over its target, before
   * the browser paints: the cell under it hides its still meanwhile, since the
   * live devices float and a project without a backdrop scene is see-through.
   * Pass a stable function.
   */
  readonly onShowingChange?: (showing: boolean) => void
}

/**
 * The one live view of the showcase: the animated backdrop and the 3D devices
 * of the active project, laid over its device cell. It hides while it moves to
 * a new cell, switches there at once, and shows again once it is in place and
 * the new project's screens are on, so nothing of one project ever appears in
 * another project's cell. Without WebGL it draws nothing, not even the
 * backdrop; the cells already show their stills.
 */
export function LiveStage({ container, target, standby = null, slides, activeIndex, theme, onShowingChange }: LiveStageProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  // Where the stage sits, which cell that box was measured from, and whether
  // the cell had stopped moving (two frames alike).
  const [placement, setPlacement] = useState<{ box: StageBox; cell: HTMLElement; still: boolean } | null>(null)
  // The slide whose screens the 3D stage last reported on, and whether it has no WebGL.
  const [readyIndex, setReadyIndex] = useState<number | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const reduceMotion = useReducedMotion() ?? false

  // Measured from the next frame, once the new cell has laid out, and on every
  // frame for a second after that and after the container or the cell
  // resizes, so the stage keeps up with a cell still moving into place. The
  // container is read in the frame, not here: on the first mount a parent's
  // ref attaches after this effect runs.
  useLayoutEffect(() => {
    const cell = target ?? standby
    if (!cell) return undefined
    let observer: ResizeObserver | null = null
    let frame = 0
    let followUntil = 0
    let last: StageBox | null = null
    let still = false
    const measure = () => {
      const host = container.current
      if (!host) return
      const over = placeOver(host.getBoundingClientRect(), cell.getBoundingClientRect())
      const box = target ? over : { ...over, top: PARKED_TOP }
      const unchanged = last !== null && sameBox(box, last)
      if (!unchanged || !still) {
        still = unchanged
        last = box
        setPlacement({ box, cell, still })
      }
      if (performance.now() < followUntil) frame = requestAnimationFrame(measure)
      if (observer || typeof ResizeObserver !== 'function') return
      observer = new ResizeObserver(follow)
      observer.observe(host)
      observer.observe(cell)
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
  }, [container, target, standby])

  // A box measured for another cell doesn't count: the stage stays hidden
  // until it has moved, and until its cell has come to rest. Meanwhile it
  // keeps that box's size, so the canvas isn't sized again for every move.
  const ours = target !== null && placement?.cell === target
  const box = placement?.box ?? null
  const placed = ours && placement.still
  // It also waits for the 3D stage to say the active project's screens are on,
  // so a screenshot still loading never leaves the last project's picture showing.
  const showing = placed && !unavailable && readyIndex === activeIndex

  // A layout effect, so the cell's still comes back in the same paint the stage leaves in.
  useLayoutEffect(() => {
    onShowingChange?.(showing)
  }, [showing, onShowingChange])

  return (
    <div
      ref={rootRef}
      data-testid="live-stage"
      data-settled={placed}
      aria-hidden="true"
      className={`pointer-events-none absolute z-[1] overflow-hidden rounded-2xl ${showing ? 'opacity-100 transition-opacity duration-200 motion-reduce:transition-none' : 'opacity-0 transition-none'}`}
      style={box ?? { left: 0, top: 0, width: 0, height: 0 }}
    >
      {/* Without WebGL the backdrop would be an opaque scene over the cell's still. */}
      {unavailable ? null : (
        <>
          <DecorativeBoundary>
            <Suspense fallback={null}>
              <ProjectBackdrop
                projectId={slides[activeIndex]?.id}
                theme={theme}
                reduceMotion={reduceMotion}
                cellRef={rootRef}
                instant
                bleed={BACKDROP_BLEED}
              />
            </Suspense>
          </DecorativeBoundary>
          <DecorativeBoundary>
            <Suspense fallback={null}>
              <DeviceStage
                slides={slides}
                activeIndex={activeIndex}
                fallback={null}
                className="absolute inset-0"
                instant
                onReady={setReadyIndex}
                onUnavailable={() => setUnavailable(true)}
              />
            </Suspense>
          </DecorativeBoundary>
        </>
      )}
    </div>
  )
}
