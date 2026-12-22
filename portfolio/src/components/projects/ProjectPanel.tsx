import { useId } from 'react'
import type { Project } from '../../../../shared/types/project'
import { LiveSiteLink } from './LiveSiteLink'
import { categoryLabel, formatIndex, metaLine, PANEL_SPACING, titleSizeClass, type PanelDensity } from './panelText'
import { TechStack } from './TechStack'

/**
 * Where the panel sits: beside the devices in a desktop row, under them in
 * two text columns on tablets (`wide`), or under them in one column with the
 * phone type scale (`stack`).
 */
export type PanelLayout = 'row' | 'wide' | 'stack'

const DENSITY: Readonly<Record<PanelLayout, PanelDensity>> = { row: 'regular', wide: 'wide', stack: 'slide' }
const COLUMNS: Readonly<Record<PanelLayout, string>> = {
  row: 'max-w-xl',
  stack: 'max-w-xl',
  wide: 'grid grid-cols-2 items-end gap-x-10',
}

// Phones show five logos before "+N more", so the stack keeps to one row.
const PHONE_MAX_ICONS = 5

// The meta line's type. On phones the spacing tightens as the screen narrows, so
// the longest line ("External Project · Full-Stack Developer") stays on one line at 320px.
const META_ROW = 'text-[11px] tracking-[0.16em]'
const META_PHONE = 'text-[10.5px] tracking-[0.1em] max-[379px]:tracking-[0.06em] max-[359px]:tracking-[0.02em]'

// The index line keeps to one line: its words never wrap, and only the bar gives way.
const INDEX_PART = 'shrink-0 whitespace-nowrap'

// Under 360px wide "View more" and "Visit site" need 274px of a 272px row; less padding and
// a smaller gap keep them on one row with room to spare. (The "Confidential" pill tightens
// there too; anything narrower still wraps cleanly.)
const BUTTON_ROW = 'flex flex-wrap items-center gap-3 max-[359px]:gap-2'
const VIEW_MORE =
  'btn-glow inline-flex items-center gap-2.5 rounded-lg bg-indigo-600 px-6 max-[359px]:px-5 text-sm font-semibold text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400'

interface ProjectPanelProps {
  readonly project: Project
  readonly index: number
  readonly total: number
  readonly layout?: PanelLayout
  /** Most logos before "+N more"; phones default to five. */
  readonly maxIcons?: number
  readonly onOpenDetails: (project: Project) => void
}

interface PanelTextProps {
  readonly project: Project
  readonly density: PanelDensity
  readonly index: number
  readonly total: number
  readonly titleId: string
}

/** Number, details line, title and tagline. */
function PanelText({ project, density, index, total, titleId }: PanelTextProps) {
  const spacing = PANEL_SPACING[density]
  const phone = density === 'slide'
  return (
    <>
      <p className={`font-mono-label flex items-center gap-3 text-sm text-slate-200 light:text-slate-800 ${spacing.index}`}>
        <span aria-hidden="true" className="h-0.5 w-12 min-w-3 bg-linear-to-r from-indigo-500 to-cyan-400" />
        <span className={INDEX_PART}>{formatIndex(index + 1)}</span>
        <span className={`${INDEX_PART} text-slate-600 light:text-slate-400`}>/ {formatIndex(total)}</span>
        {phone && (
          <span className={`${INDEX_PART} text-[10px] uppercase tracking-[0.16em] text-indigo-400 light:text-indigo-600`}>
            · {categoryLabel(project.category)}
          </span>
        )}
      </p>
      <p className={`font-mono-label uppercase text-slate-500 light:text-slate-600 ${phone ? META_PHONE : META_ROW} ${spacing.meta}`}>
        {metaLine(project)}
      </p>
      <h3
        id={titleId}
        className={`font-display font-bold leading-[1.02] tracking-tight break-words text-white light:text-slate-900 ${spacing.title} ${titleSizeClass(project.title, density)}`}
      >
        {project.title}
      </h3>
      <p className={`max-w-md leading-relaxed text-slate-300 light:text-slate-600 ${spacing.tagline}`}>{project.tagline}</p>
    </>
  )
}

interface PanelActionsProps {
  readonly project: Project
  readonly density: PanelDensity
  readonly maxIcons: number | undefined
  readonly onOpenDetails: (project: Project) => void
}

/** The stack, then "View more" and "Visit site" (or the confidential pill). */
function PanelActions({ project, density, maxIcons, onOpenDetails }: PanelActionsProps) {
  const spacing = PANEL_SPACING[density]
  const phone = density === 'slide'
  return (
    <>
      <div className={spacing.stack}>
        <TechStack
          items={project.techStack}
          variant={project.category === 'qa' ? 'chips' : 'icons'}
          maxIcons={maxIcons ?? (phone ? PHONE_MAX_ICONS : undefined)}
          tiles={phone ? 'small' : 'regular'}
        />
      </div>
      <div className={BUTTON_ROW}>
        <button
          type="button"
          aria-label={`View more about ${project.title}`}
          onClick={() => onOpenDetails(project)}
          className={`${VIEW_MORE} ${spacing.button}`}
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
export function ProjectPanel({ project, index, total, layout = 'row', maxIcons, onOpenDetails }: ProjectPanelProps) {
  const titleId = useId()
  const density = DENSITY[layout]
  const text = <PanelText project={project} density={density} index={index} total={total} titleId={titleId} />
  const actions = <PanelActions project={project} density={density} maxIcons={maxIcons} onOpenDetails={onOpenDetails} />

  return (
    <article aria-labelledby={titleId} data-layout={layout} className={`w-full ${COLUMNS[layout]}`}>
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
