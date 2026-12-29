import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react'
import type { GitHubActivity } from '../../../../shared/types/github'
import { dayTip, weekSlots } from './activityStats'
import { slotAt } from './graphGeometry'

/** The day being looked at, and where its square is. */
export interface DayTip {
  /** The day's date: looking at the same day twice changes nothing, tapping it twice lets go of it. */
  readonly date: string
  /** "5 contributions · Dec 24, 2026" */
  readonly text: string
  /** The square's left edge and top, in pixels from the frame's corner. */
  readonly left: number
  readonly top: number
  /** The square's width, which is also its height. */
  readonly size: number
  /** The middle of the square across the screen, for keeping the tip on screen. */
  readonly screenCenter: number
}

export interface DayTipHandlers {
  readonly onPointerOver: (event: PointerEvent<HTMLElement>) => void
  readonly onPointerLeave: (event: PointerEvent<HTMLElement>) => void
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void
  readonly onClick: (event: MouseEvent<HTMLElement>) => void
}

export interface DayTipApi {
  readonly tip: DayTip | null
  /** Pointer handlers for the graph (the element `graphRef` points at). */
  readonly handlers: DayTipHandlers
}

interface ScreenPoint {
  readonly clientX: number
  readonly clientY: number
}

const sameDay = (a: DayTip | null, b: DayTip | null): boolean => a !== null && b !== null && a.date === b.date

/**
 * Tracks the one day being looked at on the contribution graph, the way the
 * tech stack tracks a skill: a mouse names a day while it hovers; touch and
 * pen name it with a tap, and their hover is ignored, since it ends the moment
 * the finger lifts. A second tap on the day, a tap outside the graph, Escape,
 * the window changing size, or a new calendar lets go of it.
 *
 * `graphRef` is the element holding the week columns, each with seven slots;
 * `frameRef` is the positioned element the tip is drawn in.
 */
export function useDayTip(
  weeks: GitHubActivity['weeks'],
  graphRef: RefObject<HTMLElement | null>,
  frameRef: RefObject<HTMLElement | null>,
): DayTipApi {
  const [tip, setTip] = useState<DayTip | null>(null)
  const [tipWeeks, setTipWeeks] = useState(weeks)
  const lastPointerType = useRef('mouse')
  // A tip names a day of the calendar it was taken from, and where that day's
  // square was. When the live calendar replaces the saved one, it lets go.
  if (tipWeeks !== weeks) {
    setTipWeeks(weeks)
    setTip(null)
  }
  const open = tip !== null

  useEffect(() => {
    if (!open) return undefined

    const letGo = () => setTip(null)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') letGo()
    }
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const { target } = event
      if (target instanceof Node && graphRef.current?.contains(target)) return
      letGo()
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('resize', letGo)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('resize', letGo)
    }
  }, [open, graphRef])

  /** The day under a point on the screen, or null between the calendar's ends and outside the graph. */
  const dayAt = ({ clientX, clientY }: ScreenPoint): DayTip | null => {
    const graph = graphRef.current
    const frame = frameRef.current
    if (!graph || !frame) return null

    const slot = slotAt({ x: clientX, y: clientY }, graph.getBoundingClientRect(), weeks.length)
    if (!slot) return null
    const day = weekSlots(weeks[slot.week])[slot.weekday]
    const square = graph.children[slot.week]?.children[slot.weekday]
    if (!day || !square) return null

    const box = square.getBoundingClientRect()
    const origin = frame.getBoundingClientRect()
    return {
      date: day.date,
      text: dayTip(day),
      left: box.left - origin.left,
      top: box.top - origin.top,
      size: box.width,
      screenCenter: box.left + box.width / 2,
    }
  }

  const handlers: DayTipHandlers = {
    onPointerOver: (event) => {
      if (event.pointerType !== 'mouse') return
      const next = dayAt(event)
      setTip((current) => (sameDay(current, next) ? current : next))
    },
    onPointerLeave: (event) => {
      if (event.pointerType !== 'mouse') return
      setTip(null)
    },
    onPointerDown: (event) => {
      lastPointerType.current = event.pointerType
    },
    onClick: (event) => {
      // A mouse already names the day by hovering.
      if (lastPointerType.current === 'mouse') return
      const next = dayAt(event)
      setTip((current) => (sameDay(current, next) ? null : next))
    },
  }

  return { tip, handlers }
}
