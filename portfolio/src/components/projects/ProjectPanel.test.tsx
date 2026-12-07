import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { metaLine, titleSizeClass } from './panelText'
import { ProjectPanel } from './ProjectPanel'
import { ENGINEERING_PROJECT, QA_PROJECT } from './testProjects'

interface Overrides {
  project?: typeof ENGINEERING_PROJECT
  index?: number
  active?: boolean
  fit?: 'regular' | 'compact' | 'tiny'
}

function renderPanel({ project = ENGINEERING_PROJECT, index = 0, active = true, fit = 'regular' }: Overrides = {}) {
  const onOpenDetails = vi.fn()
  const onFocusInactive = vi.fn()
  render(
    <ProjectPanel
      project={project}
      index={index}
      total={11}
      active={active}
      fit={fit}
      onOpenDetails={onOpenDetails}
      onFocusInactive={onFocusInactive}
    />,
  )
  return { onOpenDetails, onFocusInactive }
}

function panel(): HTMLElement {
  return screen.getByRole('article')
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

  it('marks whether it is the active panel', () => {
    renderPanel({ active: false })
    expect(screen.getByRole('article', { hidden: true })).toHaveAttribute('data-active', 'false')
  })

  it('asks to activate when an inactive panel gets focus', () => {
    const { onFocusInactive } = renderPanel({ active: false, index: 3 })
    act(() => screen.getByRole('button', { name: 'View more about Flinki' }).focus())
    expect(onFocusInactive).toHaveBeenCalledWith(3)
  })

  it('does not ask to activate when it is already active', () => {
    const { onFocusInactive } = renderPanel({ active: true })
    act(() => screen.getByRole('button', { name: 'View more about Flinki' }).focus())
    expect(onFocusInactive).not.toHaveBeenCalled()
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

  it('clears a highlighted logo when the panel stops being the active one', () => {
    const props = { project: ENGINEERING_PROJECT, index: 0, total: 11, onOpenDetails: vi.fn(), onFocusInactive: vi.fn() }
    const { rerender } = render(<ProjectPanel {...props} active />)
    const react = document.querySelector('[data-skill="React"]') as HTMLElement
    fireEvent.pointerEnter(react, { pointerType: 'mouse' })
    expect(react).toHaveAttribute('data-state', 'active')

    rerender(<ProjectPanel {...props} active={false} />)

    expect(react).toHaveAttribute('data-state', 'rest')
  })

  it('gives the title its size class', () => {
    renderPanel()
    expect(screen.getByRole('heading', { level: 3 }).className).toContain(titleSizeClass('Flinki'))
  })

  // jsdom can't hit-test, so these pin the classes a real browser hit-tests with.
  it('takes clicks only while it is the visible panel', () => {
    renderPanel({ active: true })
    expect(panel()).toHaveClass('pointer-events-auto')
  })

  it('lets clicks through while it is hidden', () => {
    renderPanel({ active: false })
    expect(panel()).toHaveClass('pointer-events-none')
  })

  it('shows itself at once while it holds keyboard focus', () => {
    renderPanel({ active: false })
    expect(panel()).toHaveClass('focus-within:opacity-100')
  })

  it('tightens the type on short screens', () => {
    renderPanel({ fit: 'compact' })
    const heading = screen.getByRole('heading', { level: 3 })
    expect(heading.className).toContain(titleSizeClass('Flinki', 'compact'))
    expect(heading.className).not.toContain(titleSizeClass('Flinki', 'regular'))
  })
})

describe('ProjectPanel layouts', () => {
  const SEVEN_LOGOS = { ...ENGINEERING_PROJECT, techStack: ['Flutter', 'Dart', 'React', 'Node.js', 'TypeScript', 'Mapbox', 'Firebase'] }

  function renderLayout(layout: 'row' | 'wide' | 'slide', project = ENGINEERING_PROJECT, extra: { maxChips?: number } = {}) {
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

  it('sizes the title for phones in the slide layout', () => {
    renderLayout('slide')
    expect(screen.getByRole('heading', { level: 3 }).className).toContain(titleSizeClass('Flinki', 'slide'))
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
