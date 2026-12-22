// Adapted from https://github.com/HamishMW/portfolio (MIT, Copyright (c) 2020 Hamish Williams). See THIRD_PARTY_NOTICES.md.
import { useInView, useReducedMotion } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createDeviceScene, type DeviceScene } from './deviceScene'
import type { DeviceSlide } from './deviceTypes'

interface DeviceStageProps {
  readonly slides: readonly DeviceSlide[]
  readonly activeIndex: number
  /** Shown instead of the canvas when WebGL is unavailable. */
  readonly fallback: ReactNode
  readonly className?: string
  /** Switches every slide at once, with no tween or cross-fade: for a stage that switches out of sight. */
  readonly instant?: boolean
  /** Called with the active index once that slide's screens show their pictures (or placeholders). */
  readonly onReady?: (index: number) => void
  /** Called once when WebGL is unavailable and the fallback shows instead. */
  readonly onUnavailable?: () => void
}

// How much of the stage must be visible before the lid opens.
const IN_VIEW_AMOUNT = 0.3

function neighbours(slides: readonly DeviceSlide[], index: number): DeviceSlide[] {
  return [slides[index + 1], slides[index - 1]].filter((slide): slide is DeviceSlide => slide !== undefined)
}

/**
 * The showcase's 3D devices: each slide's pair. The first slide appears at
 * once, and later ones swap their devices in place and cross-fade their
 * screens (or switch at once, with `instant`); it reports when the active
 * slide's screens are on; the lid opens the first time the stage is in view; the devices
 * lean toward the cursor, and float gently all the while. The float never
 * settles, so frames are drawn for as long as the stage is in view, and stop
 * when it is not. Reduced motion skips every animation, the float included,
 * but still swaps the screens; frames are then drawn only while something changes.
 */
export default function DeviceStage({ slides, activeIndex, fallback, className, instant = false, onReady, onUnavailable }: DeviceStageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<DeviceScene | null>(null)
  const requestFrameRef = useRef<() => void>(() => {})
  const firstSlideShownRef = useRef(false)
  const introPlayedRef = useRef(false)
  // The latest callbacks, so a new function from the parent never re-runs a slide switch.
  const reportsRef = useRef({ onReady, onUnavailable })
  const [failed, setFailed] = useState(false)
  const reduceMotion = useReducedMotion() ?? false
  const inView = useInView(containerRef, { amount: IN_VIEW_AMOUNT })

  useLayoutEffect(() => {
    reportsRef.current = { onReady, onUnavailable }
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const scene = createDeviceScene(canvas, { onChange: () => requestFrameRef.current() })
    if (!scene) {
      setFailed(true)
      reportsRef.current.onUnavailable?.()
      return
    }
    sceneRef.current = scene
    return () => {
      sceneRef.current = null
      scene.dispose()
    }
  }, [])

  // Declared before the effects that request frames, so the request works on their first run.
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    let frame = 0
    const draw = (now: number) => {
      frame = 0
      const moving = scene.update(now)
      scene.render()
      if (moving && inView) frame = requestAnimationFrame(draw)
    }
    requestFrameRef.current = () => {
      if (frame === 0) frame = requestAnimationFrame(draw)
    }
    requestFrameRef.current()
    return () => {
      cancelAnimationFrame(frame)
      requestFrameRef.current = () => {}
    }
  }, [inView])

  // The idle float, unless the visitor prefers reduced motion. Setting it asks for a frame.
  useEffect(() => {
    sceneRef.current?.setIdle(!reduceMotion)
  }, [reduceMotion])

  useEffect(() => {
    const scene = sceneRef.current
    const container = containerRef.current
    if (!scene || !container) return
    const fit = () => {
      scene.resize(container.clientWidth, container.clientHeight)
      requestFrameRef.current()
    }
    fit()
    window.addEventListener('resize', fit)
    // The showcase's live stage sizes its box after the canvas mounts, and
    // again when it moves to a cell of another size, so watch the box too.
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null
    observer?.observe(container)
    return () => {
      window.removeEventListener('resize', fit)
      observer?.disconnect()
    }
  }, [])

  useEffect(() => {
    const scene = sceneRef.current
    const slide = slides[activeIndex]
    if (!scene || !slide) return undefined
    const first = !firstSlideShownRef.current
    scene.setSlide(slide, { immediate: instant || reduceMotion || first })
    firstSlideShownRef.current = true
    // Once the first pair is in the scene, link every device's shaders off the
    // main thread, so no later first frame (a new pair, a new size) waits on them.
    if (first) void scene.warm()
    scene.prefetch(neighbours(slides, activeIndex))
    // Reported only while this slide is still the active one.
    let current = true
    const report = () => {
      if (current) reportsRef.current.onReady?.(activeIndex)
    }
    scene.screensReady().then(report, report)
    return () => {
      current = false
    }
  }, [slides, activeIndex, reduceMotion, instant])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene || !inView || introPlayedRef.current) return
    introPlayedRef.current = true
    scene.playIntro({ immediate: reduceMotion })
  }, [inView, reduceMotion])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene || !inView || reduceMotion) return
    const onPointerMove = (event: PointerEvent) => {
      scene.setPointer(event.clientX / window.innerWidth - 0.5, event.clientY / window.innerHeight - 0.5)
    }
    window.addEventListener('pointermove', onPointerMove)
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [inView, reduceMotion])

  if (failed) return <>{fallback}</>

  return (
    <div ref={containerRef} aria-hidden="true" className={className}>
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  )
}
