// Where a pointer is on the contribution graph. The graph is columns of seven
// slots with thin gaps between them; going by position, not by the element
// under the pointer, means a gap counts as the square beside it, so a finger
// that lands between two 5px squares still names a day.

const DAYS_IN_WEEK = 7

export interface GraphSlot {
  /** The column, from 0. */
  readonly week: number
  /** The row, from 0 for Sunday. */
  readonly weekday: number
}

interface Point {
  readonly x: number
  readonly y: number
}

interface Box {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/**
 * The slot under a point, both in the same coordinates (the viewport's, as a
 * pointer event and getBoundingClientRect give them). Null outside the graph,
 * and for a graph that has no size or no columns.
 */
export function slotAt(point: Point, box: Box, weekCount: number): GraphSlot | null {
  if (weekCount <= 0 || box.width <= 0 || box.height <= 0) return null
  const across = (point.x - box.left) / box.width
  const down = (point.y - box.top) / box.height
  // Written so that a coordinate that is not a number fails too.
  const inside = across >= 0 && across < 1 && down >= 0 && down < 1
  if (!inside) return null
  return { week: Math.floor(across * weekCount), weekday: Math.floor(down * DAYS_IN_WEEK) }
}
