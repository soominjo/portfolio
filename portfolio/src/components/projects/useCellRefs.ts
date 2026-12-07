import { useMemo, useState } from 'react'

/**
 * One ref callback per device cell, and the cells they hold, as state: the
 * live stage needs the active cell's element, and refs can't be read during
 * render. The callbacks are stable, so React calls each only on mount and
 * unmount.
 */
export function useCellRefs(count: number) {
  const [cells, setCells] = useState<readonly (HTMLElement | null)[]>(() => Array.from({ length: count }, () => null))
  const refs = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => (element: HTMLElement | null) => {
        setCells((current) => (current[index] === element ? current : current.map((cell, i) => (i === index ? element : cell))))
      }),
    [count],
  )
  return { cells, refs }
}
