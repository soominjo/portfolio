import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DeckDots } from './DeckDots'

describe('DeckDots', () => {
  it('is a pointer shortcut, hidden from screen readers and out of the tab order', () => {
    const { container } = render(<DeckDots count={4} index={1} onGo={vi.fn()} />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    for (const dot of container.querySelectorAll('button')) expect(dot).toHaveAttribute('tabindex', '-1')
  })

  it('marks past, current and upcoming dots', () => {
    const { container } = render(<DeckDots count={4} index={1} onGo={vi.fn()} />)
    expect([...container.querySelectorAll('button')].map((dot) => dot.dataset.state)).toEqual(['past', 'now', 'next', 'next'])
  })

  it('goes to the dot pressed', () => {
    const onGo = vi.fn()
    const { container } = render(<DeckDots count={4} index={0} onGo={onGo} />)
    fireEvent.click(container.querySelectorAll('button')[3])
    expect(onGo).toHaveBeenCalledWith(3)
  })

  it('has one dot per project', () => {
    render(<DeckDots count={11} index={0} onGo={vi.fn()} />)
    expect(screen.getAllByRole('button', { hidden: true })).toHaveLength(11)
  })
})
