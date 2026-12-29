/**
 * What assistive tech reads in an element: its text without the parts marked
 * aria-hidden, with every run of white space as one space.
 */
export function spokenText(element: Element): string {
  const copy = element.cloneNode(true) as Element
  copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove())
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim()
}
