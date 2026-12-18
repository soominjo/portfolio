import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Projects } from './Projects'

// Keeps three.js out of this test; the stage has its own.
vi.mock('../three/devices/DeviceStage', () => ({ default: () => null }))

describe('Projects', () => {
  it('keeps the projects anchor the nav links to', () => {
    const { container } = render(<Projects />)
    expect(container.querySelector('section#projects')).not.toBeNull()
  })

  // jsdom has no matchMedia, so the showcase renders its phone deck here.
  it('introduces the section before the showcase', () => {
    render(<Projects />)
    const heading = screen.getByRole('heading', { level: 2, name: 'Featured Projects' })
    const showcase = screen.getByRole('region', { name: 'Featured projects' })
    expect(heading.compareDocumentPosition(showcase) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('shows every featured project', () => {
    render(<Projects />)
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(11)
  })
})
