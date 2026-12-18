interface DeckDotsProps {
  readonly count: number
  readonly index: number
  readonly onGo: (index: number) => void
}

type DotState = 'past' | 'now' | 'next'

// Each reaches 3:1 against its theme's page (past indigo, upcoming slate, current cyan).
const DOT_CLASS: Readonly<Record<DotState, string>> = {
  past: 'w-1.5 bg-[#6366f1]',
  now: 'w-[18px] bg-[#22d3ee] shadow-[0_0_10px_rgba(34,211,238,0.6)] light:bg-[#0891b2] light:shadow-none',
  next: 'w-1.5 bg-[#64748b]',
}

function stateOf(dot: number, index: number): DotState {
  if (dot === index) return 'now'
  return dot < index ? 'past' : 'next'
}

/**
 * Where you are in the phone deck: one dot per project, the current one a cyan
 * pill. A pointer shortcut only, like the old progress bar: Previous and Next
 * do the same for keyboards and screen readers, so the dots stay out of both.
 */
export function DeckDots({ count, index, onGo }: DeckDotsProps) {
  return (
    <div aria-hidden="true" className="flex items-center">
      {Array.from({ length: count }, (_, dot) => {
        const state = stateOf(dot, index)
        return (
          <button
            key={dot}
            type="button"
            tabIndex={-1}
            data-state={state}
            onClick={() => onGo(dot)}
            className={`grid h-6 cursor-pointer place-items-center ${state === 'now' ? 'w-6' : 'w-3'}`}
          >
            <span className={`block h-1.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none ${DOT_CLASS[state]}`} />
          </button>
        )
      })}
    </div>
  )
}
