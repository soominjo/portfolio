import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { useMemo, useRef, useState } from 'react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { COMPOSITION } from '../three/devices/framing'
import { DeviceCell } from './DeviceCell'
import { LiveStage } from './LiveStage'
import { ProjectPanel, type PanelLayout } from './ProjectPanel'
import type { ShowcaseLayoutProps } from './showcaseTypes'
import { useActiveRow } from './useActiveRow'
import { useCellRefs } from './useCellRefs'

/** Tailwind's `lg`: from here text and devices sit side by side; below it, devices on top. */
export const DESKTOP_ROWS_QUERY = '(min-width: 64rem)'
/** The `tab` breakpoint (720px): from here the text under the devices takes two columns; below it, one. */
export const TWO_COLUMN_QUERY = '(min-width: 45rem)'
/** Phones under 360px wide (a 320px iPhone SE): four logos, so the stack keeps to one row. */
export const NARROW_QUERY = '(max-width: 359px)'

/**
 * The device cell's shape: the 3D composition's own (framing.ts), so the
 * devices keep their size and no empty band is left above or below them. The
 * owner chose these shorter rows on 2026-12-22, accepting that the backdrop
 * scenes lose their top and bottom edges (the cell was 16 / 14 before, tall
 * enough to show every scene whole).
 */
export const ZIGZAG_CELL_ASPECT = `${COMPOSITION.width} / ${COMPOSITION.height}`

const EASE = [0.22, 1, 0.36, 1] as const
const ROW_PREFIX = 'project-row-'
const NARROW_MAX_ICONS = 4

// Below `lg` a hairline parts the rows. The first row starts right under the section header.
const ROW = 'border-t border-white/[0.07] py-8 first:border-t-0 first:pt-0 light:border-slate-200 lg:border-t-0 lg:py-6'
// Full width on phones, 90% and to one side in turn on tablets, its grid column on desktop.
// Never taller than most of the screen, so a phone held sideways still shows the devices whole.
const CELL = 'order-first max-h-[72svh] w-full rounded-2xl tab:w-[90%] lg:w-full'

function panelLayout(sideBySide: boolean, twoColumns: boolean): PanelLayout {
  if (sideBySide) return 'row'
  return twoColumns ? 'wide' : 'stack'
}

/**
 * Featured Projects at every width: all the projects in one list. From 1024px
 * text and devices sit side by side and swap sides on each row; below that the
 * devices come first and the text follows, in two columns from 720px and in
 * one on phones. The row crossing the middle of the screen gets the live 3D
 * stage; the rest show their stills, which float while they are on screen.
 */
export function ZigzagList({ projects, slides, theme, onOpenDetails }: ShowcaseLayoutProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const sideBySide = useMediaQuery(DESKTOP_ROWS_QUERY)
  const twoColumns = useMediaQuery(TWO_COLUMN_QUERY)
  const narrow = useMediaQuery(NARROW_QUERY)
  const rowIds = useMemo(() => projects.map((project) => ROW_PREFIX + project.id), [projects])
  const active = useActiveRow(rowIds)
  const { cells, refs } = useCellRefs(projects.length)
  // True while the live stage shows over the active row's cell, whose still then hides.
  const [stageShowing, setStageShowing] = useState(false)
  // MotionConfig's reducedMotion="user" drops the rise but keeps the fade; rows appear at once instead.
  const reduceMotion = useReducedMotion() ?? false
  const layout = panelLayout(sideBySide, twoColumns)

  return (
    <div ref={containerRef} className="clear-side-nav relative px-6 pb-10">
      <MotionConfig reducedMotion="user">
        <ol role="list" aria-label="Projects" className="mx-auto max-w-[1240px]">
          {projects.map((project, index) => {
            const flip = index % 2 === 1
            return (
              <motion.li
                key={project.id}
                id={rowIds[index]}
                data-text-side={flip ? 'right' : 'left'}
                initial={reduceMotion ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.7, ease: EASE }}
                className={ROW}
              >
                <div className={`grid items-center gap-6 tab:gap-8 lg:gap-14 ${flip ? 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]' : 'lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'}`}>
                  <div className={flip ? 'lg:order-2' : ''}>
                    <ProjectPanel
                      project={project}
                      index={index}
                      total={projects.length}
                      layout={layout}
                      maxIcons={layout === 'stack' && narrow ? NARROW_MAX_ICONS : undefined}
                      onOpenDetails={onOpenDetails}
                    />
                  </div>
                  <DeviceCell
                    ref={refs[index]}
                    slide={slides[index]}
                    theme={theme}
                    covered={stageShowing && index === active}
                    floatLate={flip}
                    style={{ aspectRatio: ZIGZAG_CELL_ASPECT }}
                    className={`${CELL} ${flip ? 'tab:ml-auto lg:order-1 lg:ml-0' : 'lg:order-none'}`}
                  />
                </div>
              </motion.li>
            )
          })}
        </ol>
      </MotionConfig>
      <LiveStage
        container={containerRef}
        target={active === null ? null : (cells[active] ?? null)}
        standby={cells[0] ?? null}
        slides={slides}
        activeIndex={active ?? 0}
        theme={theme}
        onShowingChange={setStageShowing}
      />
    </div>
  )
}
