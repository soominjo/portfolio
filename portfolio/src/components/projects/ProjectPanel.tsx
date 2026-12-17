import { useId } from 'react'
import type { Project } from '../../../../shared/types/project'
import { LiveSiteLink } from './LiveSiteLink'
import { categoryLabel, formatIndex, metaLine, PANEL_SPACING, titleSizeClass, type PanelDensity } from './panelText'
import { TechStack } from './TechStack'

/**
 * Where the panel sits: a desktop row, a tablet row (two text columns), a
 * phone slide, or a phone slide held sideways (the slide's type in two
 * columns, buttons at the top so they stay in view).
 */
export type PanelLayout = 'row' | 'wide' | 'slide' | 'slide-wide'

const DENSITY: Readonly<Record<PanelLayout, PanelDensity>> = { row: 'regular', wide: 'wide', slide: 'slide', 'slide-wide': 'slide' }
const COLUMNS: Readonly<Record<PanelLayout, string>> = {
  row: 'max-w-xl',
  slide: 'max-w-xl',
  wide: 'grid grid-cols-2 items-end gap-x-10',
  'slide-wide': 'grid grid-cols-2 items-start gap-x-8',
}

// Phones show five logos before "+N more", so the stack keeps to one row.
const SLIDE_MAX_ICONS = 5

// The meta line's type. On phones the spacing tightens as the screen narrows, so
// the longest line ("External Project · Full-Stack Developer") stays on one line at 320px.
const META_ROW = 'text-[11px] tracking-[0.16em]'
const META_SLIDE = 'text-[10.5px] tracking-[0.1em] max-[379px]:tracking-[0.06em] max-[359px]:tracking-[0.02em]'

// Under 360px wide (only the phone deck renders there) the two buttons need 274px of a
// 272px row; less padding and a smaller gap keep them on one row with room to spare.
const BUTTON_ROW = 'flex flex-wrap items-center gap-3 max-[359px]:gap-2'
const VIEW_MORE =
  'btn-glow inline-flex items-center gap-2.5 rounded-lg bg-indigo-600 px-6 max-[359px]:px-5 text-sm font-semibold text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400'

interface ProjectPanelProps {
  readonly project: Project
  readonly index: number
  readonly total: number
  readonly layout?: PanelLayout
  /** False while the panel is off screen, so a highlighted logo clears. */
  readonly stackVisible?: boolean
  /** Most QA chips before "+N more" (short screens keep chips to one row). */
  readonly maxChips?: number
  /** Most logos before "+N more"; slides default to five. */
  readonly maxIcons?: number
  /**
   * False takes "View more" and "Visit site" out of the Tab order, so Tab in
   * the deck reaches the slide on screen rather than slide 1.
   */
  readonly tabbable?: boolean
  /**
   * Puts "View more" and "Visit site" above the stack, so on short phones
   * they stay in view and the stack is what scrolls.
   */
  readonly buttonsFirst?: boolean
  readonly onOpenDetails: (project: Project) => void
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
        className={`font-mono-label uppercase text-slate-500 light:text-slate-600 ${slide ? META_SLIDE : META_ROW} ${spacing.meta}`}
      >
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

/** The stack, then "View more" and "Visit site" (or the buttons first). */
function PanelActions({ project, density, stackVisible, maxChips, maxIcons, tabbable, buttonsFirst, onOpenDetails }: PanelPartProps & {
  stackVisible: boolean
  maxChips: number | undefined
  maxIcons: number | undefined
  tabbable: boolean
  buttonsFirst: boolean
  onOpenDetails: (project: Project) => void
}) {
  const spacing = PANEL_SPACING[density]
  // The stack's spacing is the gap between the two, so it goes on whichever comes first.
  const stack = (
    <div className={buttonsFirst ? undefined : spacing.stack}>
      <TechStack
        items={project.techStack}
        variant={project.category === 'qa' ? 'chips' : 'icons'}
        visible={stackVisible}
        maxIcons={maxIcons ?? (density === 'slide' ? SLIDE_MAX_ICONS : undefined)}
        maxChips={maxChips}
        tiles={density === 'slide' ? 'small' : 'regular'}
      />
    </div>
  )
  const buttons = (
    <div className={`${BUTTON_ROW} ${buttonsFirst ? spacing.stack : ''}`}>
      <button
        type="button"
        aria-label={`View more about ${project.title}`}
        tabIndex={tabbable ? undefined : -1}
        onClick={() => onOpenDetails(project)}
        className={`${VIEW_MORE} ${spacing.button}`}
      >
        View more <span aria-hidden="true">&rarr;</span>
      </button>
      <LiveSiteLink project={project} className={spacing.button} tabbable={tabbable} />
    </div>
  )
  return buttonsFirst ? (
    <>
      {buttons}
      {stack}
    </>
  ) : (
    <>
      {stack}
      {buttons}
    </>
  )
}

/**
 * One project's text: number, details line, title, tagline, stack, "View
 * more" and "Visit site". In the `wide` layout the stack and buttons take a
 * second column.
 */
export function ProjectPanel(props: ProjectPanelProps) {
  const { project, index, total, layout = 'row', stackVisible = true, maxChips, maxIcons, tabbable = true, buttonsFirst = false, onOpenDetails } = props
  const titleId = useId()
  const density = DENSITY[layout]
  const twoColumns = layout === 'wide' || layout === 'slide-wide'
  const text = <PanelText project={project} density={density} index={index} total={total} titleId={titleId} />
  const actions = (
    <PanelActions
      project={project}
      density={density}
      stackVisible={stackVisible}
      maxChips={maxChips}
      maxIcons={maxIcons}
      tabbable={tabbable}
      buttonsFirst={buttonsFirst}
      onOpenDetails={onOpenDetails}
    />
  )

  return (
    <article
      aria-labelledby={titleId}
      data-layout={layout}
      className={`w-full ${COLUMNS[layout]}`}
    >
      {twoColumns ? (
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
