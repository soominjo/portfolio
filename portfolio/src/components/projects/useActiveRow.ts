import { useEffect, useState } from 'react'

// A line across the middle of the viewport; the row crossing it is active.
const MIDLINE = '-50% 0px -50% 0px'

/** The latest row crossing the midline, or `previous` when none is. */
export function nextActiveRow(previous: number, crossing: ReadonlySet<number>): number {
  return crossing.size === 0 ? previous : Math.max(...crossing)
}

/**
 * Index of the row crossing the middle of the viewport, or null until one has
 * crossed. It never guesses 0, so a page that opens partway down the list
 * never shows the first row's state first. Keeps the last row once none
 * crosses. Pass a stable array: a new one re-observes every row.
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
        if (crossing.size > 0) setActive((previous) => nextActiveRow(previous ?? 0, crossing))
      },
      { rootMargin: MIDLINE },
    )
    for (const id of rowIds) {
      const row = document.getElementById(id)
      if (row) observer.observe(row)
    }
    return () => observer.disconnect()
  }, [rowIds])

  return active
}
