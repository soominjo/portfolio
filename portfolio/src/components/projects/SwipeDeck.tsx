import { useRef, type MouseEvent } from 'react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { DeckDots } from './DeckDots'
import { DeviceCell } from './DeviceCell'
import { LiveStage } from './LiveStage'
import { NextProjectButton } from './NextProjectButton'
import { ProjectPanel } from './ProjectPanel'
import type { ShowcaseLayoutProps } from './showcaseTypes'
import { useCellRefs } from './useCellRefs'
import { useDeckScroll } from './useDeckScroll'

/** Phones 700px tall or less, where four QA chips on two rows don't fit: two, then "+N more". */
export const SHORT_SCREEN_QUERY = '(max-height: 700px)'
/** Small phones held sideways: no device box, and the text in two columns. */
export const SHORT_WIDE_QUERY = '(max-height: 519px) and (min-width: 560px)'
/** Phones under 360px wide (a 320px iPhone SE): four logos, so the stack keeps to one row. */
export const NARROW_QUERY = '(max-width: 359px)'
/**
 * Phones under 640px tall (an iPhone SE's deck is 548px), and so every phone held sideways: the
 * stack would be cut off or push the buttons out of view, so it's left out. The longest slide at
 * 360px wide needs 625px for it, with the box at its floor.
 */
export const VERY_SHORT_QUERY = '(max-height: 639px)'

// Held sideways (SHORT_WIDE_QUERY, spelled out in full so Tailwind generates it) the controls
// share one row, 48px instead of 92, so a slide keeps 62px at the bottom for them, not 106.
const SLIDE =
  'flex w-full flex-none snap-start flex-col pt-3 pb-[106px] [@media(max-height:519px)_and_(min-width:560px)]:pb-[62px] [scroll-snap-stop:always]'
const CONTROLS =
  'absolute right-[104px] bottom-2.5 left-4 flex flex-col [@media(max-height:519px)_and_(min-width:560px)]:flex-row [@media(max-height:519px)_and_(min-width:560px)]:items-center [@media(max-height:519px)_and_(min-width:560px)]:gap-2'
const NEXT_SLOT = '[@media(max-height:519px)_and_(min-width:560px)]:min-w-0 [@media(max-height:519px)_and_(min-width:560px)]:flex-1'

// QA chips kept to one row on those screens: two, then "+N more".
const SHORT_MAX_CHIPS = 2
const NARROW_MAX_ICONS = 4

// The device box: the phone mockup's height at most, smaller on short screens, gone on very
// short ones. Where a slide's text needs more room (two rows of chips, a two-line title) the
// box gives way first, as far as the text needs; only enlarged text takes it to its 48px
// floor, and only then does the text scroll. (A fixed floor of 152 or 120px left a band of
// heights, just above where the box comes back, where the longest slides' buttons were cut.)
// The 700px height step is bounded below: Tailwind emits it after the 619px one, so it would win.
const MEDIA =
  'mx-4 shrink-[100] min-h-12 rounded-2xl h-[clamp(152px,calc(100svh-508px),332px)] [@media(min-height:620px)_and_(max-height:700px)]:h-[clamp(152px,calc(100svh-483px),332px)] [@media(max-height:619px)]:h-[clamp(120px,calc(100svh-483px),332px)] [@media(max-height:519px)]:hidden'

// The slide's text. Only the box shrinks: the text never does, so it never ends a fraction of
// a pixel short of its content. It is capped at what the box leaves at its floor (all of it
// once the box is gone), and scrolls only past that. Its top space steps down with the
// height; each step is bounded, so the shorter one wins. deck-text (index.css) fades a
// sideways slide's text column out at the bottom while more of it is below.
const TEXT =
  'deck-text min-h-0 flex-[1_0_auto] max-h-[calc(100%-48px)] [@media(max-height:519px)]:max-h-full overflow-y-auto px-6 pt-4 [@media(min-height:401px)_and_(max-height:700px)]:pt-3 [@media(max-height:400px)]:pt-2'

// tabindex -1 keeps an off-screen slide's text out of the Tab order, but a press could still
// focus it, and the slide's focus handler would pull the deck back to it mid-glide.
const keepPressFocus = (event: MouseEvent) => event.preventDefault()

// The track snaps one slide at a time; a mouse drag turns snapping off until it lets go.
const TRACK =
  'flex h-full cursor-grab snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain outline-offset-[-4px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&.dragging]:cursor-grabbing [&.dragging]:snap-none [&.dragging]:select-none focus-visible:outline-2 focus-visible:outline-[#f8fafc] light:focus-visible:outline-[#0f172a]'

const PREVIOUS =
  'grid size-11 flex-none place-items-center rounded-full border border-[rgba(148,163,184,0.28)] text-[#94a3b8] hover:text-white disabled:cursor-default disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#f8fafc] light:border-[rgba(15,23,42,0.16)] light:text-[#475569] light:hover:text-slate-900 light:focus-visible:outline-[#0f172a]'

/**
 * Featured Projects under 720px: one project per screen width, on a stage one
 * screen tall. Swipe, drag, ← →, Previous, the Next preview or the dots move
 * it. The bottom strip, left of the chat orb's corner, holds the controls, and
 * no slide content reaches it. Every slide stays readable by screen readers,
 * and focus landing in one brings it into view. Tab reaches only the slide on
 * screen (its buttons, never another slide's text), so it never jumps away.
 */
export function SwipeDeck({ projects, slides, theme, startIndex, onActiveChange, onOpenDetails }: ShowcaseLayoutProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const { index, scrolling, goTo, onKeyDown } = useDeckScroll(trackRef, { startIndex, onIndexChange: onActiveChange })
  const { cells, refs } = useCellRefs(projects.length)
  const shortScreen = useMediaQuery(SHORT_SCREEN_QUERY)
  const shortWide = useMediaQuery(SHORT_WIDE_QUERY)
  const narrow = useMediaQuery(NARROW_QUERY)
  const veryShort = useMediaQuery(VERY_SHORT_QUERY)
  const count = projects.length
  const atEnd = index === count - 1
  const next = projects[(index + 1) % count]

  return (
    <div ref={stageRef} role="region" aria-roledescription="carousel" aria-label="Featured projects" className="relative h-svh overflow-x-clip pt-16">
      <div
        ref={trackRef}
        data-deck-track
        tabIndex={0}
        onKeyDown={onKeyDown}
        aria-label={`Featured projects, ${count} slides. Swipe, or use the arrow keys.`}
        className={TRACK}
      >
        {projects.map((project, i) => (
          <div
            key={project.id}
            data-slide={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}: ${project.title}`}
            onFocus={() => {
              if (i !== index) goTo(i, false)
            }}
            className={SLIDE}
          >
            <DeviceCell ref={refs[i]} slide={slides[i]} theme={theme} className={MEDIA} />
            {/* Chromium lets Tab reach a scrolling box with nothing focusable inside; off screen, these have nothing. */}
            <div
              data-testid="slide-text"
              tabIndex={i === index ? undefined : -1}
              onMouseDown={i === index ? undefined : keepPressFocus}
              className={TEXT}
            >
              <ProjectPanel
                project={project}
                index={i}
                total={count}
                layout={shortWide ? 'slide-wide' : 'slide'}
                stackVisible={i === index}
                tabbable={i === index}
                withStack={!veryShort}
                maxChips={shortScreen ? SHORT_MAX_CHIPS : undefined}
                maxIcons={narrow ? NARROW_MAX_ICONS : undefined}
                onOpenDetails={onOpenDetails}
              />
            </div>
          </div>
        ))}
      </div>

      <div className={CONTROLS}>
        <div className="flex h-11 flex-none items-center gap-2">
          <button type="button" aria-label="Previous project" disabled={index === 0} onClick={() => goTo(index - 1)} className={PREVIOUS}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 5-7 7 7 7" />
            </svg>
          </button>
          <DeckDots count={count} index={index} onGo={(dot) => goTo(dot)} />
        </div>
        <div className={NEXT_SLOT}>
          <NextProjectButton next={next} atEnd={atEnd} onClick={() => goTo(atEnd ? 0 : index + 1)} />
        </div>
      </div>

      <LiveStage container={stageRef} target={cells[index] ?? null} slides={slides} activeIndex={index} theme={theme} hidden={scrolling} />
    </div>
  )
}
