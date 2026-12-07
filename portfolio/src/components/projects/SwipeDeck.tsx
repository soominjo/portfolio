import { useRef } from 'react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { DeckDots } from './DeckDots'
import { DeviceCell } from './DeviceCell'
import { LiveStage } from './LiveStage'
import { NextProjectButton } from './NextProjectButton'
import { ProjectPanel } from './ProjectPanel'
import type { ShowcaseLayoutProps } from './showcaseTypes'
import { useCellRefs } from './useCellRefs'
import { useDeckScroll } from './useDeckScroll'

/** Phones about 620px tall or less (an iPhone SE in Safari is about 548): a smaller device box, one stack row. */
export const SHORT_SCREEN_QUERY = '(max-height: 619px)'
/** Small phones held sideways: no device box, and the text in two columns. */
export const SHORT_WIDE_QUERY = '(max-height: 519px) and (min-width: 560px)'

// QA chips kept to one row on short screens: two, then "+N more".
const SHORT_MAX_CHIPS = 2

// The device box: the phone mockup's height, smaller on short screens, gone on very short ones.
const MEDIA =
  'mx-4 flex-none rounded-2xl h-[clamp(152px,calc(100svh-508px),332px)] [@media(max-height:700px)]:h-[clamp(152px,calc(100svh-483px),332px)] [@media(max-height:619px)]:h-[clamp(120px,calc(100svh-483px),332px)] [@media(max-height:519px)]:hidden'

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
 * and focus landing in one brings it into view.
 */
export function SwipeDeck({ projects, slides, theme, startIndex, onActiveChange, onOpenDetails }: ShowcaseLayoutProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const { index, scrolling, goTo, onKeyDown } = useDeckScroll(trackRef, { startIndex, onIndexChange: onActiveChange })
  const { cells, refs } = useCellRefs(projects.length)
  const shortScreen = useMediaQuery(SHORT_SCREEN_QUERY)
  const shortWide = useMediaQuery(SHORT_WIDE_QUERY)
  const count = projects.length
  const atEnd = index === count - 1
  const next = projects[(index + 1) % count]

  return (
    <div ref={stageRef} role="region" aria-roledescription="carousel" aria-label="Featured projects" className="relative h-svh pt-16">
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
            className="flex w-full flex-none snap-start flex-col pt-3 pb-[106px] [scroll-snap-stop:always]"
          >
            <DeviceCell ref={refs[i]} slide={slides[i]} theme={theme} className={MEDIA} />
            <div data-testid="slide-text" className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 [@media(max-height:700px)]:pt-3">
              <ProjectPanel
                project={project}
                index={i}
                total={count}
                layout={shortWide ? 'wide' : 'slide'}
                stackVisible={i === index}
                maxChips={shortScreen ? SHORT_MAX_CHIPS : undefined}
                onOpenDetails={onOpenDetails}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="absolute right-[104px] bottom-2.5 left-4 flex flex-col">
        <div className="flex h-11 items-center gap-2">
          <button type="button" aria-label="Previous project" disabled={index === 0} onClick={() => goTo(index - 1)} className={PREVIOUS}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 5-7 7 7 7" />
            </svg>
          </button>
          <DeckDots count={count} index={index} onGo={(dot) => goTo(dot)} />
        </div>
        <NextProjectButton next={next} atEnd={atEnd} onClick={() => goTo(atEnd ? 0 : index + 1)} />
      </div>

      <LiveStage container={stageRef} target={cells[index] ?? null} slides={slides} activeIndex={index} theme={theme} hidden={scrolling} />
    </div>
  )
}
