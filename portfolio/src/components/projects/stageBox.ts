/** Where the live stage sits, in px, inside its positioning container. */
export interface StageBox {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** The target's box measured from the container's top-left corner: both come from getBoundingClientRect. */
export function placeOver(container: DOMRectReadOnly, target: DOMRectReadOnly): StageBox {
  return { left: target.left - container.left, top: target.top - container.top, width: target.width, height: target.height }
}
