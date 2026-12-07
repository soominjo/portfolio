import { useEffect, useState } from 'react'

// A line across the middle of the viewport; the step crossing it is active.
const STEP_MIDLINE = '-50% 0px -50% 0px'

/** The latest step crossing the midline, or `previous` when none is. */
export function nextActiveStep(previous: number, crossing: ReadonlySet<number>): number {
  return crossing.size === 0 ? previous : Math.max(...crossing)
}

/**
 * Index of the scroll step crossing the middle of the viewport. Each id names
 * an element (one per step) stacked down a scroll track. Starts at 0 and keeps
 * the last value while no step crosses, e.g. before the track is reached.
 * Pass a stable array: a new one re-observes every step.
 */
export function useActiveStep(stepIds: readonly string[]): number {
  const [active, setActive] = useState(0)

  useEffect(() => {
    const crossing = new Set<number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const index = stepIds.indexOf(entry.target.id)
          if (index === -1) continue
          if (entry.isIntersecting) crossing.add(index)
          else crossing.delete(index)
        }
        setActive((previous) => nextActiveStep(previous, crossing))
      },
      { rootMargin: STEP_MIDLINE },
    )

    for (const id of stepIds) {
      const step = document.getElementById(id)
      if (step) observer.observe(step)
    }

    return () => observer.disconnect()
  }, [stepIds])

  return active
}

/**
 * Index of the row crossing the middle of the viewport, or null until one has
 * crossed. Unlike useActiveStep it never guesses 0, so a page that opens partway
 * down a list never shows the first row's state first. Keeps the last row once
 * none crosses. Pass a stable array: a new one re-observes every row.
 */
export function useActiveRow(rowIds: readonly string[]): number | null {
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const crossing = new Set<number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const index = rowIds.indexOf(entry.target.id)
          if (index === -1) continue
          if (entry.isIntersecting) crossing.add(index)
          else crossing.delete(index)
        }
        if (crossing.size > 0) setActive((previous) => nextActiveStep(previous ?? 0, crossing))
      },
      { rootMargin: STEP_MIDLINE },
    )
    for (const id of rowIds) {
      const row = document.getElementById(id)
      if (row) observer.observe(row)
    }
    return () => observer.disconnect()
  }, [rowIds])

  return active
}
