import { MotionConfig, motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { DeviceCell } from './DeviceCell'
import { LiveStage } from './LiveStage'
import { ProjectPanel } from './ProjectPanel'
import type { ShowcaseLayoutProps } from './showcaseTypes'
import { useActiveRow } from './useActiveStep'

/** Tailwind's `lg`: from here text and devices sit side by side; below it, devices on top. */
export const DESKTOP_ROWS_QUERY = '(min-width: 64rem)'

/**
 * The device cell's shape, the one value to tune. The user asked for rows tall
 * enough to show each backdrop scene's figures, traces and labels, so it
 * starts square and comes down only as far as no scene clips.
 */
export const ZIGZAG_CELL_ASPECT = '1 / 1'

const EASE = [0.22, 1, 0.36, 1] as const
const ROW_PREFIX = 'project-row-'

function useCellRefs(count: number) {
  const [cells, setCells] = useState<readonly (HTMLElement | null)[]>(() => Array.from({ length: count }, () => null))
  // One stable callback per row, so React calls each only on mount and unmount.
  const refs = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => (element: HTMLElement | null) => {
        setCells((current) => (current[index] === element ? current : current.map((cell, i) => (i === index ? element : cell))))
      }),
    [count],
  )
  return { cells, refs }
}

/**
 * Featured Projects from 720px: every project in one list, text and devices
 * swapping sides on each row. The row crossing the middle of the screen gets
 * the live 3D stage; the rest show their stills.
 */
export function ZigzagList({ projects, slides, theme, startIndex, onActiveChange, onOpenDetails }: ShowcaseLayoutProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const sideBySide = useMediaQuery(DESKTOP_ROWS_QUERY)
  const rowIds = useMemo(() => projects.map((project) => ROW_PREFIX + project.id), [projects])
  const active = useActiveRow(rowIds)
  const { cells, refs } = useCellRefs(projects.length)
  const started = useRef(false)

  useEffect(() => {
    if (active !== null) onActiveChange(active)
  }, [active, onActiveChange])

  // Coming from the phone deck (a rotated tablet, a resized window), bring the
  // project you were on into view, but only while the list itself is on screen.
  useEffect(() => {
    if (started.current) return
    started.current = true
    const container = containerRef.current
    const row = document.getElementById(rowIds[startIndex] ?? '')
    if (startIndex <= 0 || !container || !row) return
    const box = container.getBoundingClientRect()
    if (box.top < window.innerHeight && box.bottom > 0) row.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [rowIds, startIndex])

  return (
    <div ref={containerRef} className="clear-side-nav relative px-6 pb-16">
      <MotionConfig reducedMotion="user">
        <ol role="list" aria-label="Projects" className="mx-auto max-w-[1240px]">
          {projects.map((project, index) => {
            const flip = index % 2 === 1
            return (
              <motion.li
                key={project.id}
                id={rowIds[index]}
                data-text-side={flip ? 'right' : 'left'}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.7, ease: EASE }}
                className="border-t border-white/[0.07] py-10 first:border-t-0 light:border-slate-200 lg:border-t-0 lg:py-14"
              >
                <div className={`grid items-center gap-8 lg:gap-14 ${flip ? 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]' : 'lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'}`}>
                  <div className={flip ? 'lg:order-2' : ''}>
                    <ProjectPanel project={project} index={index} total={projects.length} layout={sideBySide ? 'row' : 'wide'} onOpenDetails={onOpenDetails} />
                  </div>
                  <DeviceCell
                    ref={refs[index]}
                    slide={slides[index]}
                    theme={theme}
                    style={{ aspectRatio: ZIGZAG_CELL_ASPECT }}
                    className={`order-first w-[90%] rounded-2xl lg:w-full ${flip ? 'ml-auto lg:order-1 lg:ml-0' : 'lg:order-none'}`}
                  />
                </div>
              </motion.li>
            )
          })}
        </ol>
      </MotionConfig>
      <LiveStage container={containerRef} target={active === null ? null : (cells[active] ?? null)} slides={slides} activeIndex={active ?? 0} theme={theme} />
    </div>
  )
}
