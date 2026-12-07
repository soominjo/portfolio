import { useId } from 'react'
import type { Project } from '../../../../shared/types/project'
import { LiveSiteLink } from './LiveSiteLink'
import { categoryLabel, formatIndex, metaLine, PANEL_SPACING, titleSizeClass, type PanelDensity } from './panelText'
import { TechStack } from './TechStack'
import type { ViewportFit } from './useViewportFit'

/** Where the panel sits: a desktop row, a tablet row (two text columns) or a phone slide. */
export type PanelLayout = 'row' | 'wide' | 'slide'

// Phones show five logos before "+N more", so the stack keeps to one row.
const SLIDE_MAX_ICONS = 5

interface ProjectPanelProps {
  readonly project: Project
  readonly index: number
  readonly total: number
  readonly layout?: PanelLayout
  /** False while the panel is off screen, so a highlighted logo clears. */
  readonly stackVisible?: boolean
  /** Most QA chips before "+N more" (short screens keep chips to one row). */
  readonly maxChips?: number
  readonly onOpenDetails: (project: Project) => void
  /** The retiring pinned stage: whether this stacked panel is the one on show. */
  readonly active?: boolean
  /** The retiring pinned stage: short screens get tighter type and spacing. */
  readonly fit?: ViewportFit
  /** The retiring pinned stage: called when focus lands in a hidden panel. */
  readonly onFocusInactive?: (index: number) => void
}

// The pinned stage stacks its panels, so only the visible one may take clicks.
// A panel holding keyboard focus shows at once, so the focus ring is never invisible.
const VISIBILITY = {
  active: 'pointer-events-auto translate-y-0 opacity-100',
  inactive: 'pointer-events-none translate-y-3 opacity-0 focus-within:translate-y-0 focus-within:opacity-100 focus-within:transition-none',
} as const

function densityFor(layout: PanelLayout, fit: ViewportFit): PanelDensity {
  if (layout === 'slide') return 'slide'
  return fit === 'regular' ? 'regular' : 'compact'
}

function stackingClass(active: boolean | undefined): string {
  if (active === undefined) return ''
  return `transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${active ? VISIBILITY.active : VISIBILITY.inactive}`
}

interface PanelPartProps {
  readonly project: Project
  readonly density: PanelDensity
}

/** Number, details line, title and tagline. */
function PanelText({ project, density, index, total, titleId }: PanelPartProps & { index: number; total: number; titleId: string }) {
  const spacing = PANEL_SPACING[density]
  const slide = density === 'slide'
  return (
    <>
      <p className={`font-mono-label flex items-center gap-3 text-sm text-slate-200 light:text-slate-800 ${spacing.index}`}>
        <span aria-hidden="true" className="h-0.5 w-12 bg-linear-to-r from-indigo-500 to-cyan-400" />
        <span>{formatIndex(index + 1)}</span>
        <span className="text-slate-600 light:text-slate-400">/ {formatIndex(total)}</span>
        {slide && (
          <span className="text-[10px] uppercase tracking-[0.16em] text-indigo-400 light:text-indigo-600">· {categoryLabel(project.category)}</span>
        )}
      </p>
      <p
        className={`font-mono-label text-[11px] uppercase tracking-[0.16em] text-slate-500 light:text-slate-600 ${slide ? 'text-[10.5px] tracking-[0.1em] max-[379px]:tracking-[0.06em]' : ''} ${spacing.meta}`}
      >
        {metaLine(project)}
      </p>
      <h3
        id={titleId}
        className={`font-display font-bold leading-[1.02] tracking-tight text-white light:text-slate-900 ${spacing.title} ${titleSizeClass(project.title, density)}`}
      >
        {project.title}
      </h3>
      <p className={`max-w-md leading-relaxed text-slate-300 light:text-slate-600 ${spacing.tagline}`}>{project.tagline}</p>
    </>
  )
}

/** The stack, then "View more" and "Visit site". */
function PanelActions({ project, density, stackVisible, maxChips, onOpenDetails }: PanelPartProps & {
  stackVisible: boolean
  maxChips: number | undefined
  onOpenDetails: (project: Project) => void
}) {
  const spacing = PANEL_SPACING[density]
  return (
    <>
      <div className={spacing.stack}>
        <TechStack
          items={project.techStack}
          variant={project.category === 'qa' ? 'chips' : 'icons'}
          visible={stackVisible}
          maxIcons={density === 'slide' ? SLIDE_MAX_ICONS : undefined}
          maxChips={maxChips}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-label={`View more about ${project.title}`}
          onClick={() => onOpenDetails(project)}
          className={`btn-glow inline-flex items-center gap-2.5 rounded-lg bg-indigo-600 px-6 text-sm font-semibold text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${spacing.button}`}
        >
          View more <span aria-hidden="true">&rarr;</span>
        </button>
        <LiveSiteLink project={project} className={spacing.button} />
      </div>
    </>
  )
}

/**
 * One project's text: number, details line, title, tagline, stack, "View
 * more" and "Visit site". In the `wide` layout the stack and buttons take a
 * second column.
 */
export function ProjectPanel(props: ProjectPanelProps) {
  const { project, index, total, layout = 'row', stackVisible = true, maxChips, onOpenDetails, active, fit = 'regular', onFocusInactive } = props
  const titleId = useId()
  const density = densityFor(layout, fit)
  const text = <PanelText project={project} density={density} index={index} total={total} titleId={titleId} />
  const actions = (
    <PanelActions project={project} density={density} stackVisible={active ?? stackVisible} maxChips={maxChips} onOpenDetails={onOpenDetails} />
  )

  return (
    <article
      aria-labelledby={titleId}
      data-active={active}
      data-layout={layout}
      onFocus={active === false && onFocusInactive ? () => onFocusInactive(index) : undefined}
      className={`w-full ${layout === 'wide' ? 'grid grid-cols-2 items-end gap-x-10' : 'max-w-xl'} ${stackingClass(active)}`}
    >
      {layout === 'wide' ? (
        <>
          <div data-column="1">{text}</div>
          <div data-column="2">{actions}</div>
        </>
      ) : (
        <>
          {text}
          {actions}
        </>
      )}
    </article>
  )
}
