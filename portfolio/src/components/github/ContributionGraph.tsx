import { useReducedMotion } from 'framer-motion'
import { memo, useLayoutEffect, useRef } from 'react'
import type { GitHubActivity } from '../../../../shared/types/github'
import { edgeShift } from '../skills/tooltipPosition'
import { monthLabels, weekSlots } from './activityStats'
import { LEVEL_FILLS, SQUARE, TOP_LEVEL_GLOW } from './levelLooks'
import { useDayTip, type DayTip } from './useDayTip'

interface ContributionGraphProps {
  readonly weeks: GitHubActivity['weeks']
  /** What the whole graph says, as one image: "287 contributions in the last year, on 59 days". */
  readonly label: string
  /** True once the graph is on screen: its columns fade in then. */
  readonly shown: boolean
}

// Sunday is the top row, as on GitHub; every other row is named.
const WEEKDAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''] as const
// Each column starts its fade this long after the one before it.
const COLUMN_STAGGER_MS = 12
// The tip keeps this far from either screen edge, and its foot this far above its square.
const SCREEN_MARGIN_PX = 8
const TIP_GAP_PX = 8

const COLUMN = 'grid gap-y-(--gap)'
const COLUMN_FADE = 'transition-opacity duration-450 ease-out'

interface WeekColumnsProps {
  readonly weeks: GitHubActivity['weeks']
  /** False while the graph waits off screen. */
  readonly visible: boolean
  /** False under reduced motion: the columns show without the fade. */
  readonly staggered: boolean
}

/**
 * One column per week, seven slots each, Sunday first. A slot outside the
 * calendar (before its first day, after its last) is an empty square, so every
 * day stays on its weekday's row. Kept out of the re-render a hovered day
 * causes.
 */
const WeekColumns = memo(function WeekColumns({ weeks, visible, staggered }: WeekColumnsProps) {
  return (
    <>
      {weeks.map((week, index) => (
        <div
          key={week[0].date}
          className={`${COLUMN} ${staggered ? COLUMN_FADE : ''} ${visible ? 'opacity-100' : 'opacity-0'}`}
          style={staggered ? { transitionDelay: `${index * COLUMN_STAGGER_MS}ms` } : undefined}
        >
          {weekSlots(week).map((day, weekday) =>
            day ? (
              <span
                key={weekday}
                data-date={day.date}
                data-level={day.level}
                className={`${SQUARE} ${LEVEL_FILLS[day.level]} ${day.level === 4 ? TOP_LEVEL_GLOW : ''}`}
              />
            ) : (
              <span key={weekday} className={SQUARE} />
            ),
          )}
        </div>
      ))}
    </>
  )
})

interface DayTipBubbleProps {
  readonly tip: DayTip
}

/**
 * A ring on the day being looked at and its count above it. Decorative: the
 * graph's label and the numbers beside it carry the same story for assistive
 * tech. Near a screen edge the bubble slides sideways rather than run off it.
 *
 * The bubble is one box placed by its left edge. Centring it with a sideways
 * transform would leave that box counted where it lands, and on a phone a day
 * near the right edge then lets the page scroll sideways.
 */
function DayTipBubble({ tip }: DayTipBubbleProps) {
  const bubbleRef = useRef<HTMLSpanElement>(null)

  // Before the first paint: the bubble's width is only known once it is drawn.
  useLayoutEffect(() => {
    const bubble = bubbleRef.current
    if (!bubble) return

    const halfWidth = bubble.offsetWidth / 2
    const shift = edgeShift({
      center: tip.screenCenter,
      halfWidth,
      viewportWidth: document.documentElement.clientWidth,
      margin: SCREEN_MARGIN_PX,
    })
    bubble.style.left = `${tip.left + tip.size / 2 - halfWidth + shift}px`
  }, [tip])

  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      <span
        data-testid="day-ring"
        className="absolute rounded-[22%] outline-[1.5px] outline-offset-1 outline-white light:outline-slate-900"
        style={{ left: tip.left, top: tip.top, width: tip.size, height: tip.size }}
      />
      <span
        ref={bubbleRef}
        data-testid="day-tip"
        className="absolute -translate-y-full rounded-md bg-white px-2.25 py-1.25 font-mono-label text-[11px] leading-[1.2] font-medium whitespace-nowrap text-[#05070f] light:bg-slate-900 light:text-white"
        style={{ top: tip.top - TIP_GAP_PX }}
      >
        {tip.text}
      </span>
    </span>
  )
}

/**
 * The year as GitHub draws it: a column per week, a square per day, shaded by
 * how much happened that day, with month names above and Mon, Wed and Fri at
 * the side on wide screens. The columns share the width, so the graph fits any
 * screen. Hovering a day (or tapping it) names its count and date.
 */
export function ContributionGraph({ weeks, label, shown }: ContributionGraphProps) {
  const reduceMotion = useReducedMotion() === true
  const frameRef = useRef<HTMLDivElement>(null)
  const graphRef = useRef<HTMLDivElement>(null)
  const { tip, handlers } = useDayTip(weeks, graphRef, frameRef)
  const columns = { gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }

  return (
    <div
      ref={frameRef}
      className="relative grid max-w-230 grid-cols-[minmax(0,1fr)] gap-x-2 gap-y-1.5 [--gap:clamp(1.5px,0.28vw,3px)] lg:grid-cols-[auto_minmax(0,1fr)]"
    >
      <div
        aria-hidden="true"
        className="grid h-3 gap-x-(--gap) font-mono-label text-[9px] leading-none text-slate-400 lg:col-start-2 lg:text-[10px] light:text-slate-600"
        style={columns}
      >
        {monthLabels(weeks).map((month) => (
          <span key={month.week} className="row-start-1 whitespace-nowrap" style={{ gridColumnStart: month.week + 1 }}>
            {month.name}
          </span>
        ))}
      </div>

      {/* The squares set the row heights. Size containment keeps these names out
          of it (their lines are taller than a square on a narrow desktop), so
          the column's width is given: three letters of a fixed-width font. */}
      <div
        aria-hidden="true"
        className="hidden w-[3ch] grid-rows-7 gap-y-(--gap) font-mono-label text-[9.5px] leading-none text-slate-400 [contain:size] lg:col-start-1 lg:row-start-2 lg:grid light:text-slate-600"
      >
        {WEEKDAY_LABELS.map((name, weekday) => (
          <span key={weekday} className="flex items-center">
            {name}
          </span>
        ))}
      </div>

      <div
        ref={graphRef}
        role="img"
        aria-label={label}
        className="grid gap-x-(--gap) lg:col-start-2 lg:row-start-2"
        style={columns}
        {...handlers}
      >
        <WeekColumns weeks={weeks} visible={shown || reduceMotion} staggered={!reduceMotion} />
      </div>

      {tip && <DayTipBubble tip={tip} />}
    </div>
  )
}
