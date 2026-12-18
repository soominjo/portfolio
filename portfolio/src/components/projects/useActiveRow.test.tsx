import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { intersection } from '../../test/controls'
import { nextActiveRow, useActiveRow } from './useActiveRow'

const ROW_IDS = ['row-a', 'row-b', 'row-c'] as const

function Harness() {
  const active = useActiveRow(ROW_IDS)
  return (
    <>
      {ROW_IDS.map((id) => (
        <div key={id} id={id} />
      ))}
      <p data-testid="row">{active === null ? 'none' : active}</p>
    </>
  )
}

describe('nextActiveRow', () => {
  it('picks the latest crossing row', () => {
    expect(nextActiveRow(0, new Set([1, 3]))).toBe(3)
  })

  it('keeps the previous row when none cross', () => {
    expect(nextActiveRow(2, new Set())).toBe(2)
  })
})

describe('useActiveRow', () => {
  it('knows no row until one crosses the middle of the viewport, so nothing shows for the wrong project', async () => {
    render(<Harness />)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(screen.getByTestId('row')).toHaveTextContent('none')
  })

  it('follows the row crossing the middle, from the first report', async () => {
    intersection.byId = { 'row-b': true }
    render(<Harness />)
    await waitFor(() => expect(screen.getByTestId('row')).toHaveTextContent('1'))
  })

  it('prefers the later row when two cross', async () => {
    intersection.byId = { 'row-b': true, 'row-c': true }
    render(<Harness />)
    await waitFor(() => expect(screen.getByTestId('row')).toHaveTextContent('2'))
  })
})
