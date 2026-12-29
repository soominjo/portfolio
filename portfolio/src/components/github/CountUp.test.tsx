import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { reducedMotion } from '../../test/controls'
import { spokenText } from '../../test/spokenText'
import { CountUp } from './CountUp'

// Short counts, so the tests do not wait out the page's 1.3 seconds.
const QUICK = 120

const output = (): HTMLElement => screen.getByTestId('count-up-output')
const shownNumber = (): number => Number((output().textContent ?? '').replace(/,/g, ''))
const pause = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms))

describe('CountUp', () => {
  it('holds at zero until it is told to play', async () => {
    render(<CountUp value={287} play={false} durationMs={QUICK} />)
    await pause(QUICK * 2)
    expect(output()).toHaveTextContent(/^0$/)
  })

  it('counts up to the number once playing', async () => {
    const { rerender } = render(<CountUp value={287} play={false} durationMs={QUICK} />)
    rerender(<CountUp value={287} play durationMs={QUICK} />)
    await waitFor(() => expect(output()).toHaveTextContent(/^287$/), { timeout: 3000 })
  })

  it('groups the thousands', async () => {
    render(<CountUp value={1234} play durationMs={QUICK} />)
    await waitFor(() => expect(output()).toHaveTextContent(/^1,234$/), { timeout: 3000 })
  })

  it('waits its turn before counting', async () => {
    render(<CountUp value={287} play durationMs={QUICK} delayMs={60_000} />)
    await pause(QUICK * 3)
    expect(output()).toHaveTextContent(/^0$/)
  })

  it('tells assistive tech the final number, whatever is on screen', () => {
    const { container } = render(<CountUp value={1234} play={false} />)
    expect(spokenText(container)).toBe('1,234')
    expect(output()).toHaveAttribute('aria-hidden', 'true')
  })

  it('holds the final width, so the words beside it stay put', () => {
    render(<CountUp value={1234} play={false} />)
    const sizer = screen.getByTestId('count-up-sizer')
    expect(sizer).toHaveTextContent(/^1,234$/)
    expect(sizer).toHaveClass('invisible')
    expect(sizer).toHaveAttribute('aria-hidden', 'true')
  })

  // The live calendar can arrive after the saved one has been counted. The
  // first number is most of the second, so a count that started over from zero
  // would spend a third of its time below it.
  it('counts on from the number on screen when the number changes', async () => {
    const { rerender } = render(<CountUp value={1500} play durationMs={QUICK} />)
    await waitFor(() => expect(output()).toHaveTextContent(/^1,500$/), { timeout: 3000 })

    rerender(<CountUp value={1800} play durationMs={QUICK * 4} />)
    const seen: number[] = []
    await waitFor(
      () => {
        seen.push(shownNumber())
        expect(output()).toHaveTextContent(/^1,800$/)
      },
      { timeout: 3000, interval: 20 },
    )
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(1500)
  })

  it('shows the final number at once under reduced motion', () => {
    reducedMotion.value = true
    render(<CountUp value={1234} play={false} />)
    expect(output()).toHaveTextContent(/^1,234$/)
  })
})
