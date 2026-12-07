import type { Project } from '../../../../shared/types/project'
import { nextLabel } from './showcaseOrder'

interface NextProjectButtonProps {
  /** The project the button leads to. */
  readonly next: Project
  /** True on the last project, where the button goes back to the first. */
  readonly atEnd: boolean
  readonly onClick: () => void
}

const CENTRE = 0.5

// Cyan on the dark page (text 10.5:1), deep teal on the light one (white text 5.4:1).
const PILL =
  'flex min-h-12 w-full items-center gap-2.5 rounded-full bg-[#22d3ee] py-1.5 pr-4 pl-1.5 text-left text-[#04121a] shadow-[0_0_22px_rgba(34,211,238,0.35),0_6px_18px_rgba(34,211,238,0.18)] max-[379px]:gap-2 max-[379px]:pr-3.5 light:bg-[#0e7490] light:text-white light:shadow-[0_8px_20px_-6px_rgba(14,116,144,0.55)]'
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#f8fafc] light:focus-visible:outline-[#0f172a]'
// A new preview fades in (index.css `next-in`); reduced motion swaps it at once.
const FADE_IN = 'animate-[next-in_0.28s_cubic-bezier(0.22,1,0.36,1)] motion-reduce:animate-none'

function ArrowIcon() {
  return (
    <svg data-testid="next-arrow-icon" aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] flex-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 5 7 7-7 7" />
    </svg>
  )
}

function LoopIcon() {
  return (
    <svg data-testid="next-loop-icon" aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] flex-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 12a8.5 8.5 0 0 1 14.6-5.9L20.5 8.5" />
      <path d="M20.5 3.5v5h-5" />
      <path d="M20.5 12a8.5 8.5 0 0 1-14.6 5.9L3.5 15.5" />
      <path d="M3.5 20.5v-5h5" />
    </svg>
  )
}

/**
 * The phone deck's Next button, a preview of where it leads: a thumbnail of
 * the next project and its name (a short name where the title is long), or
 * "Back to first" on the last project. Screen readers hear the visible words
 * plus the full name: "Next: CMS, Commission Monitoring System".
 */
export function NextProjectButton({ next, atEnd, onClick }: NextProjectButtonProps) {
  const name = nextLabel(next)
  const focusX = Math.round((next.screenFocusX ?? CENTRE) * 100)

  return (
    <button type="button" onClick={onClick} className={`${PILL} ${FOCUS}`}>
      <span
        key={`thumb-${next.id}`}
        aria-hidden="true"
        className={`h-9 w-[46px] flex-none overflow-hidden rounded-[18px_8px_8px_18px] bg-[#05070f] shadow-[inset_0_0_0_1px_rgba(4,18,26,0.35)] max-[379px]:w-10 ${FADE_IN}`}
      >
        {next.imageUrl && (
          <img src={next.imageUrl} alt="" draggable={false} className="h-full w-full object-cover" style={{ objectPosition: `${focusX}% 0` }} />
        )}
      </span>
      <span key={`name-${next.id}`} data-preview className={`min-w-0 flex-1 text-[13.5px] leading-[1.2] font-semibold [text-wrap:balance] max-[379px]:text-[13px] ${FADE_IN}`}>
        <span className="font-mono-label mr-1.5 text-[10px] font-medium tracking-[0.14em] uppercase">{atEnd ? 'Back to first' : 'Next'}</span>
        <span className="sr-only">:</span> {name}
        {name !== next.title && <span className="sr-only">, {next.title}</span>}
      </span>
      {atEnd ? <LoopIcon /> : <ArrowIcon />}
    </button>
  )
}
