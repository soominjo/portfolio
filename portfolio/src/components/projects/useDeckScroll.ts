import { useReducedMotion } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'

// How long the track must be still before a scroll counts as over, where the browser has no scrollend.
const QUIET_MS = 150
// A mouse drag starts after this much travel, and moves on a slide past this distance or speed.
const DRAG_START_PX = 6
const SWIPE_PX = 48
const SWIPE_PX_PER_MS = 0.35

/** The slide whose resting scroll position is nearest `scrollLeft`. */
export function nearestSlide(scrollLeft: number, rests: readonly number[]): number {
  let best = 0
  for (let i = 1; i < rests.length; i += 1) {
    if (Math.abs(scrollLeft - rests[i]) < Math.abs(scrollLeft - rests[best])) best = i
  }
  return best
}

/** Where each slide rests: its left edge less the track's scroll padding. */
function restsOf(track: HTMLElement): number[] {
  const padding = Number.parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0
  return [...track.children].map((child) => Math.max(0, (child as HTMLElement).offsetLeft - padding))
}

/** Scrolls the track to a slide, kept in range, and returns the slide it went to. */
function scrollToSlide(track: HTMLElement, target: number, animate: boolean): number {
  const rests = restsOf(track)
  const landed = Math.max(0, Math.min(rests.length - 1, target))
  track.scrollTo({ left: rests[landed] ?? 0, behavior: animate ? 'smooth' : 'instant' })
  return landed
}

interface DeckScrollOptions {
  readonly startIndex: number
  readonly onIndexChange?: (index: number) => void
}

export interface DeckScroll {
  /** The slide at rest, or the one the track is nearest while it moves. */
  readonly index: number
  /** True from the first scroll event until the track comes to rest with nothing holding it. */
  readonly scrolling: boolean
  /** Moves to a slide: a glide, or a jump with reduced motion or `smooth` false. */
  readonly goTo: (index: number, smooth?: boolean) => void
  /** ← and → move a slide. */
  readonly onKeyDown: (event: KeyboardEvent) => void
}

/** Lets a mouse drag the track sideways and snap, as a finger swipe does natively. */
function attachMouseDrag(track: HTMLElement, goTo: (index: number) => void): () => void {
  let drag: { x: number; left: number; start: number; moved: boolean; id: number; lastX: number; lastT: number; speed: number } | null = null
  const swallowClick = (event: Event) => {
    event.preventDefault()
    event.stopPropagation()
  }
  const onDown = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    const start = nearestSlide(track.scrollLeft, restsOf(track))
    drag = { x: event.clientX, left: track.scrollLeft, start, moved: false, id: event.pointerId, lastX: event.clientX, lastT: event.timeStamp, speed: 0 }
  }
  const onMove = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return
    const dx = event.clientX - drag.x
    if (!drag.moved && Math.abs(dx) > DRAG_START_PX) {
      drag.moved = true
      track.setPointerCapture?.(event.pointerId)
      track.classList.add('dragging')
    }
    if (!drag.moved) return
    track.scrollLeft = drag.left - dx
    drag.speed = (event.clientX - drag.lastX) / Math.max(1, event.timeStamp - drag.lastT)
    drag.lastX = event.clientX
    drag.lastT = event.timeStamp
  }
  const onUp = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return
    const done = drag
    drag = null
    if (!done.moved) return
    track.classList.remove('dragging')
    const dx = event.clientX - done.x
    let target = done.start
    if (dx < -SWIPE_PX || done.speed < -SWIPE_PX_PER_MS) target += 1
    else if (dx > SWIPE_PX || done.speed > SWIPE_PX_PER_MS) target -= 1
    goTo(target)
    // The click that ends a drag must not press the button under the pointer.
    track.addEventListener('click', swallowClick, { capture: true, once: true })
    setTimeout(() => track.removeEventListener('click', swallowClick, { capture: true }), 0)
  }
  track.addEventListener('pointerdown', onDown)
  track.addEventListener('pointermove', onMove)
  track.addEventListener('pointerup', onUp)
  track.addEventListener('pointercancel', onUp)
  return () => {
    track.removeEventListener('pointerdown', onDown)
    track.removeEventListener('pointermove', onMove)
    track.removeEventListener('pointerup', onUp)
    track.removeEventListener('pointercancel', onUp)
  }
}

/**
 * Tells `onChange` when a finger or the mouse button goes down on the track
 * (true) and when the last one lets go (false). Touches report through touch
 * events, because the browser cancels a touch's pointer once it scrolls; the
 * mouse button can come up anywhere, so its release is heard on the window.
 */
function attachHold(track: HTMLElement, onChange: (held: boolean) => void): () => void {
  const onTouch = (event: TouchEvent) => onChange(event.touches.length > 0)
  const onDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') onChange(true)
  }
  const onUp = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') onChange(false)
  }
  track.addEventListener('touchstart', onTouch, { passive: true })
  track.addEventListener('touchend', onTouch)
  track.addEventListener('touchcancel', onTouch)
  track.addEventListener('pointerdown', onDown)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  return () => {
    track.removeEventListener('touchstart', onTouch)
    track.removeEventListener('touchend', onTouch)
    track.removeEventListener('touchcancel', onTouch)
    track.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
  }
}

/**
 * A horizontal snap-scrolling deck: which slide is on screen, whether the
 * track is moving, and ways to move it. Finger swipes, find in page and focus
 * all scroll the track natively; the index follows whatever scrolled it.
 */
export function useDeckScroll(track: RefObject<HTMLElement | null>, { startIndex, onIndexChange }: DeckScrollOptions): DeckScroll {
  const reduceMotion = useReducedMotion() ?? false
  const [index, setIndex] = useState(startIndex)
  const [scrolling, setScrolling] = useState(false)
  const jumped = useRef(false)

  // A glide reports its slide through the scroll events; a jump has to say so itself.
  const goTo = (target: number, smooth = true) => {
    const element = track.current
    if (!element) return
    const animate = smooth && !reduceMotion
    const landed = scrollToSlide(element, target, animate)
    if (!animate) setIndex(landed)
  }

  // Only on mount: later start indexes are just this deck reporting back.
  useLayoutEffect(() => {
    const element = track.current
    if (jumped.current || !element) return
    jumped.current = true
    element.scrollTo({ left: restsOf(element)[startIndex] ?? 0, behavior: 'instant' })
  }, [track, startIndex])

  useEffect(() => {
    const element = track.current
    if (!element) return undefined
    let frame = 0
    let quiet = 0
    // A finger or mouse still on the track means the scroll isn't over, even if it has paused.
    let held = false
    const follow = () => setIndex(nearestSlide(element.scrollLeft, restsOf(element)))
    const settle = () => {
      window.clearTimeout(quiet)
      if (held) return
      setScrolling(false)
      follow()
    }
    const waitForQuiet = () => {
      window.clearTimeout(quiet)
      quiet = window.setTimeout(settle, QUIET_MS)
    }
    const onScroll = () => {
      setScrolling(true)
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(follow)
      waitForQuiet()
    }
    element.addEventListener('scroll', onScroll, { passive: true })
    element.addEventListener('scrollend', settle)
    const detachHold = attachHold(element, (down) => {
      const released = held && !down
      held = down
      if (released) waitForQuiet()
    })
    const detachDrag = attachMouseDrag(element, (target) => {
      const landed = scrollToSlide(element, target, !reduceMotion)
      if (reduceMotion) setIndex(landed)
    })
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(quiet)
      element.removeEventListener('scroll', onScroll)
      element.removeEventListener('scrollend', settle)
      detachHold()
      detachDrag()
    }
  }, [track, reduceMotion])

  useEffect(() => {
    onIndexChange?.(index)
  }, [index, onIndexChange])

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      goTo(index + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goTo(index - 1)
    }
  }

  return { index, scrolling, goTo, onKeyDown }
}
