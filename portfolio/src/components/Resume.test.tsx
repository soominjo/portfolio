import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Resume } from './Resume'

describe('Resume', () => {
  const realPrint = window.print
  const print = vi.fn()

  beforeEach(() => {
    vi.useFakeTimers()
    print.mockClear()
    // jsdom's own print only reports that it is not implemented.
    window.print = print
  })

  afterEach(() => {
    vi.useRealTimers()
    window.print = realPrint
  })

  // The owner's call, 2026-12-24: the page used to open the print dialog by
  // itself, 400 ms after it rendered.
  it('does not open the print dialog by itself', () => {
    render(<Resume />)
    vi.advanceTimersByTime(2000)
    expect(print).not.toHaveBeenCalled()
  })

  it('prints when the visitor presses the button', () => {
    render(<Resume />)
    fireEvent.click(screen.getByRole('button', { name: 'Print / Save as PDF' }))
    expect(print).toHaveBeenCalledTimes(1)
  })
})
