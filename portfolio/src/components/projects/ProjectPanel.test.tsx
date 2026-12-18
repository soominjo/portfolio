import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { metaLine, titleSizeClass } from './panelText'
import { ProjectPanel, type PanelLayout } from './ProjectPanel'
import { ENGINEERING_PROJECT, QA_PROJECT } from './testProjects'

interface Overrides {
  project?: typeof ENGINEERING_PROJECT
  index?: number
}

function renderPanel({ project = ENGINEERING_PROJECT, index = 0 }: Overrides = {}) {
  const onOpenDetails = vi.fn()
  render(<ProjectPanel project={project} index={index} total={11} onOpenDetails={onOpenDetails} />)
  return { onOpenDetails }
}

describe('ProjectPanel', () => {
  it('shows the index, meta line, title and tagline', () => {
    renderPanel()
    expect(screen.getByText('01')).toBeInTheDocument()
    expect(screen.getByText('/ 11')).toBeInTheDocument()
    expect(screen.getByText('External Project · Full-Stack Developer')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Flinki' })).toBeInTheDocument()
    expect(screen.getByText(ENGINEERING_PROJECT.tagline)).toBeInTheDocument()
  })

  it('uses logo tiles for engineering and chips for QA', () => {
    renderPanel()
    expect(screen.getAllByRole('img').length).toBeGreaterThan(0)
  })

  it('shows QA practices as chips, not logos', () => {
    renderPanel({ project: QA_PROJECT })
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByText('Manual Testing')).toBeInTheDocument()
    expect(screen.getByText('Personal Project · QA Engineer')).toBeInTheDocument()
  })

  it('opens details from View more', () => {
    const { onOpenDetails } = renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'View more about Flinki' }))
    expect(onOpenDetails).toHaveBeenCalledWith(ENGINEERING_PROJECT)
  })

  it('links to the live site in a new tab', () => {
    renderPanel()
    const link = screen.getByRole('link', { name: 'Visit site for Flinki (opens in a new tab)' })
    expect(link).toHaveAttribute('href', 'https://flinki.co/')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('shows no site link for a project without a live site', () => {
    renderPanel({ project: QA_PROJECT })
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('clears a highlighted logo when its slide leaves the screen', () => {
    const props = { project: ENGINEERING_PROJECT, index: 0, total: 11, layout: 'slide' as const, onOpenDetails: vi.fn() }
    const { rerender } = render(<ProjectPanel {...props} stackVisible />)
    const react = document.querySelector('[data-skill="React"]') as HTMLElement
    fireEvent.pointerEnter(react, { pointerType: 'mouse' })
    expect(react).toHaveAttribute('data-state', 'active')

    rerender(<ProjectPanel {...props} stackVisible={false} />)

    expect(react).toHaveAttribute('data-state', 'rest')
  })

  it('gives the title its size class', () => {
    renderPanel()
    expect(screen.getByRole('heading', { level: 3 }).className).toContain(titleSizeClass('Flinki'))
  })
})

describe('ProjectPanel layouts', () => {
  const SEVEN_LOGOS = { ...ENGINEERING_PROJECT, techStack: ['Flutter', 'Dart', 'React', 'Node.js', 'TypeScript', 'Mapbox', 'Firebase'] }

  function renderLayout(layout: PanelLayout, project = ENGINEERING_PROJECT, extra: { maxChips?: number } = {}) {
    const onOpenDetails = vi.fn()
    render(<ProjectPanel project={project} index={2} total={11} layout={layout} onOpenDetails={onOpenDetails} {...extra} />)
    return { onOpenDetails }
  }

  it('shows the category on the index line only in the slide layout', () => {
    renderLayout('slide', QA_PROJECT)
    expect(screen.getByText('· QA Engineering')).toBeInTheDocument()
  })

  it('leaves the category off the index line in the row layout', () => {
    renderLayout('row', QA_PROJECT)
    expect(screen.queryByText('· QA Engineering')).toBeNull()
    expect(screen.getByText('03')).toBeInTheDocument()
  })

  it('puts the stack and buttons in a second column in the wide layout', () => {
    renderLayout('wide')
    const second = document.querySelector('[data-column="2"]') as HTMLElement
    expect(within(second).getByRole('list', { name: 'Tech stack' })).toBeInTheDocument()
    expect(within(second).getByRole('button', { name: 'View more about Flinki' })).toBeInTheDocument()
    expect(within(document.querySelector('[data-column="1"]') as HTMLElement).getByRole('heading', { level: 3 })).toBeInTheDocument()
  })

  it('shows at most five logos in the slide layout', () => {
    renderLayout('slide', SEVEN_LOGOS)
    expect(screen.getAllByRole('img')).toHaveLength(5)
    expect(screen.getByText('+2 more')).toBeInTheDocument()
  })

  it('caps QA chips when asked to', () => {
    renderLayout('slide', QA_PROJECT, { maxChips: 1 })
    expect(screen.getByText('+1 more')).toBeInTheDocument()
  })

  // Two font sizes on one element leave the winner to Tailwind's CSS order, and 11px won:
  // at 320px the longest meta line then took two lines.
  it('gives the slide meta line one font size, tighter still under 360px, so it keeps to one line', () => {
    renderLayout('slide')
    const meta = screen.getByText(metaLine(ENGINEERING_PROJECT))
    expect(meta).toHaveClass('text-[10.5px]', 'max-[359px]:tracking-[0.02em]')
    expect(meta).not.toHaveClass('text-[11px]')
    expect(meta).not.toHaveClass('tracking-[0.16em]')
  })

  // The sideways column is 240px at 560 wide, and the longest meta line sets 245.7px at
  // 10.5px with no spacing: it took two lines and pushed the title under the controls.
  it('sets the sideways meta line at 10px, with no spacing under 600px, so it keeps to one line', () => {
    renderLayout('slide-wide')
    const meta = screen.getByText(metaLine(ENGINEERING_PROJECT))
    expect(meta).toHaveClass('text-[10px]', 'tracking-[0.02em]', 'max-[600px]:tracking-normal')
    expect(meta).not.toHaveClass('text-[10.5px]')
  })

  // At 568 wide "09 / 11 · QA ENGINEERING" broke into four pieces: every part of the
  // line shrank and wrapped. Now only the bar in front gives way.
  it('keeps the index line on one line, letting only its bar shrink', () => {
    renderLayout('slide-wide', QA_PROJECT)
    for (const part of ['03', '/ 11', '· QA Engineering']) {
      expect(screen.getByText(part), part).toHaveClass('shrink-0', 'whitespace-nowrap')
    }
    expect(screen.getByText('03').previousElementSibling).toHaveClass('w-12', 'min-w-3')
  })

  it('keeps the meta line at 11px with wide spacing in the row layout', () => {
    renderLayout('row')
    expect(screen.getByText(metaLine(ENGINEERING_PROJECT))).toHaveClass('text-[11px]', 'tracking-[0.16em]')
  })

  // At 320px the two buttons need 274px of a 272px row, so Visit site wrapped out of view.
  it('keeps View more and Visit site on one row on phones under 360px wide', () => {
    renderLayout('slide')
    const viewMore = screen.getByRole('button', { name: 'View more about Flinki' })
    expect(viewMore).toHaveClass('max-[359px]:px-5')
    expect(viewMore.parentElement).toHaveClass('max-[359px]:gap-2')
  })

  it('sizes the title for phones in the slide layout', () => {
    renderLayout('slide')
    expect(screen.getByRole('heading', { level: 3 }).className).toContain(titleSizeClass('Flinki', 'slide'))
  })

  it('uses the smaller logo tiles in the slide layout', () => {
    renderLayout('slide', SEVEN_LOGOS)
    expect(screen.getByRole('img', { name: 'Flutter' })).toHaveClass('size-[38px]')
  })

  it('shows fewer logos when asked, for the narrowest phones', () => {
    render(<ProjectPanel project={SEVEN_LOGOS} index={0} total={11} layout="slide" maxIcons={4} onOpenDetails={vi.fn()} />)
    expect(screen.getAllByRole('img')).toHaveLength(4)
    expect(screen.getByText('+3 more')).toBeInTheDocument()
  })

  it('lays a sideways phone slide out in two columns with the slide type, buttons at the top', () => {
    renderLayout('slide-wide', SEVEN_LOGOS)
    const article = screen.getByRole('article')
    expect(article.querySelector('[data-column="2"]')).toContainElement(screen.getByRole('button', { name: 'View more about Flinki' }))
    expect(article).toHaveClass('items-start')
    expect(screen.getByRole('heading', { level: 3 }).className).toContain(titleSizeClass('Flinki', 'slide-wide'))
    expect(screen.getByText('· Engineering')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Flutter' })).toHaveClass('size-[38px]')
  })

  it('leaves the stack out when asked, with no gap left under the buttons', () => {
    render(<ProjectPanel project={ENGINEERING_PROJECT} index={0} total={11} layout="slide" withStack={false} onOpenDetails={vi.fn()} />)
    expect(screen.queryByRole('list', { name: 'Tech stack' })).toBeNull()
    const row = screen.getByRole('button', { name: 'View more about Flinki' }).parentElement as HTMLElement
    expect(row.className).not.toMatch(/(^|\s)mb-/)
  })

  it('shows the stack above the buttons by default', () => {
    renderLayout('slide')
    const stack = screen.getByRole('list', { name: 'Tech stack' })
    const button = screen.getByRole('button', { name: 'View more about Flinki' })
    expect(stack.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  // In a sideways slide the tagline ends its column, and a margin after it still
  // counts as overflow in the scrolling text block: 16px of scroll for nothing.
  it('drops the tagline margin where it ends a column in a phone slide', () => {
    renderLayout('slide-wide')
    expect(screen.getByText(ENGINEERING_PROJECT.tagline)).toHaveClass('last:mb-0')
  })

  it('keeps the tagline margin in tablet rows, where it sets the columns apart', () => {
    renderLayout('wide')
    expect(screen.getByText(ENGINEERING_PROJECT.tagline)).not.toHaveClass('last:mb-0')
  })

  // Where a phone slide's text has to scroll (split screen, enlarged text), the buttons
  // stay whole and in view: their row sticks to the bottom of the scrolling text block,
  // on the section's own background so the text passes under it.
  it("keeps the buttons in view while a phone slide's text scrolls under them", () => {
    renderLayout('slide')
    const row = screen.getByRole('button', { name: 'View more about Flinki' }).parentElement as HTMLElement
    expect(row).toHaveClass('sticky', 'bottom-0', 'bg-[#05070f]', 'light:bg-[#f7f9fc]')
  })

  // Sticking is only painting: the buttons stay after the text in the page, so Tab
  // order, focus and what a screen reader reads don't change.
  it('leaves the sticky buttons after the text, in the Tab order as before', () => {
    renderLayout('slide')
    const tagline = screen.getByText(ENGINEERING_PROJECT.tagline)
    const button = screen.getByRole('button', { name: 'View more about Flinki' })
    expect(tagline.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(button).not.toHaveAttribute('tabindex')
  })

  it('keeps the button column at the top of a sideways slide while its text scrolls', () => {
    renderLayout('slide-wide')
    expect(screen.getByRole('article').querySelector('[data-column="2"]')).toHaveClass('sticky', 'top-0')
  })

  it('never sticks the buttons in desktop rows', () => {
    renderLayout('row')
    expect(screen.getByRole('button', { name: 'View more about Flinki' }).parentElement).not.toHaveClass('sticky')
  })

  it('never sticks the buttons or their column in tablet rows', () => {
    renderLayout('wide')
    expect(screen.getByRole('button', { name: 'View more about Flinki' }).parentElement).not.toHaveClass('sticky')
    expect(screen.getByRole('article').querySelector('[data-column="2"]')).not.toHaveClass('sticky')
  })

  it('sizes the title for its half-width column in the wide layout', () => {
    renderLayout('wide')
    expect(screen.getByRole('heading', { level: 3 }).className).toContain(titleSizeClass('Flinki', 'wide'))
  })

  it('wraps a word too long for its column instead of pushing the page sideways', () => {
    renderLayout('row')
    expect(screen.getByRole('heading', { level: 3 })).toHaveClass('break-words')
  })

  it('is never hidden in the new layouts', () => {
    renderLayout('row')
    const article = screen.getByRole('article')
    expect(article).not.toHaveAttribute('aria-hidden')
    expect(article.className).not.toMatch(/\bopacity-0\b/)
    expect(article.className).not.toMatch(/pointer-events-none/)
  })

  it('opens the details for its project', () => {
    const { onOpenDetails } = renderLayout('wide')
    fireEvent.click(screen.getByRole('button', { name: 'View more about Flinki' }))
    expect(onOpenDetails).toHaveBeenCalledWith(ENGINEERING_PROJECT)
  })
})

describe('metaLine', () => {
  it.each([
    ['internal', 'Internal System · Full-Stack Developer'],
    ['external', 'External Project · Full-Stack Developer'],
    ['personal', 'Personal Project · Full-Stack Developer'],
  ] as const)('labels the %s type', (type, line) => {
    expect(metaLine({ type, role: 'Full-Stack Developer' })).toBe(line)
  })
})

describe('titleSizeClass', () => {
  it('steps the type down at 13 and 19 characters', () => {
    const large = titleSizeClass('x'.repeat(12))
    const medium = titleSizeClass('x'.repeat(13))
    const small = titleSizeClass('x'.repeat(19))
    expect(new Set([large, medium, small]).size).toBe(3)
    expect(titleSizeClass('x'.repeat(18))).toBe(medium)
    expect(titleSizeClass('Commission Monitoring System')).toBe(small)
  })
})
