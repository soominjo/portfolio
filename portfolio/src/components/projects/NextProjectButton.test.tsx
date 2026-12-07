import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Project } from '../../../../shared/types/project'
import { NextProjectButton } from './NextProjectButton'
import { ENGINEERING_PROJECT, QA_PROJECT } from './testProjects'

const CMS: Project = {
  ...ENGINEERING_PROJECT,
  id: 'commission-monitoring-system',
  title: 'Commission Monitoring System',
  imageUrl: '/projects/commission-monitoring-system.webp',
  screenFocusX: 0.3,
}
const MYTHICA: Project = { ...QA_PROJECT, id: 'mythica', title: 'Mythica', imageUrl: '/projects/mythica.webp' }

describe('NextProjectButton', () => {
  it('names the next project by its short name, and the full name for screen readers', () => {
    render(<NextProjectButton next={CMS} atEnd={false} onClick={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Next: CMS, Commission Monitoring System' })).toBeInTheDocument()
    expect(screen.getByText(', Commission Monitoring System')).toHaveClass('sr-only')
  })

  it('says a short title once', () => {
    render(<NextProjectButton next={MYTHICA} atEnd={false} onClick={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Next: Mythica' })).toBeInTheDocument()
  })

  it('reads Back to first on the last project, with a loop icon', () => {
    render(<NextProjectButton next={ENGINEERING_PROJECT} atEnd onClick={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Back to first: Flinki' })).toBeInTheDocument()
    expect(screen.getByTestId('next-loop-icon')).toBeInTheDocument()
    expect(screen.queryByTestId('next-arrow-icon')).toBeNull()
  })

  it('shows a thumbnail of the next project, hidden from screen readers', () => {
    const { container } = render(<NextProjectButton next={CMS} atEnd={false} onClick={vi.fn()} />)
    const thumb = container.querySelector('img') as HTMLImageElement
    expect(thumb).toHaveAttribute('src', '/projects/commission-monitoring-system.webp')
    expect(thumb).toHaveAttribute('alt', '')
    expect(thumb.style.objectPosition).toBe('30% 0px')
  })

  it('is at least 48px tall, with the focus ring on each theme', () => {
    render(<NextProjectButton next={CMS} atEnd={false} onClick={vi.fn()} />)
    const button = screen.getByRole('button')
    expect(button).toHaveClass('min-h-12')
    expect(button).toHaveClass('focus-visible:outline-[#f8fafc]')
    expect(button).toHaveClass('light:focus-visible:outline-[#0f172a]')
  })

  it('fades a new preview in, unless motion is reduced', () => {
    render(<NextProjectButton next={CMS} atEnd={false} onClick={vi.fn()} />)
    const name = screen.getByText('CMS', { exact: false }).closest('[data-preview]') as HTMLElement
    expect(name.className).toContain('animate-[next-in')
    expect(name).toHaveClass('motion-reduce:animate-none')
  })

  it('calls onClick', () => {
    const onClick = vi.fn()
    render(<NextProjectButton next={CMS} atEnd={false} onClick={onClick} />)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })
})
