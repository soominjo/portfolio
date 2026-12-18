import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { DeviceCell } from './DeviceCell'

const SLIDE: DeviceSlide = {
  id: 'flinki',
  label: 'Flinki',
  devices: 'laptop+phone',
  desktopUrl: '/projects/flinki.webp',
  tabletUrl: null,
  mobileUrl: null,
  stillUrl: '/projects/devices/flinki.webp',
  finish: 'silver',
  desktopFocusX: 0.5,
}

describe('DeviceCell', () => {
  it("shows the project's still on a glow in its own colours", () => {
    render(<DeviceCell slide={SLIDE} theme="dark" />)
    const cell = screen.getByTestId('device-cell')
    expect(cell.querySelector('img')).toHaveAttribute('src', '/projects/devices/flinki.webp')
    expect(cell.style.backgroundImage).toMatch(/rgba\(124, ?58, ?237, ?0\.26\)/)
  })

  it('follows the theme', () => {
    render(<DeviceCell slide={SLIDE} theme="light" />)
    expect(screen.getByTestId('device-cell').style.backgroundImage).toMatch(/rgba\(124, ?58, ?237, ?0\.11\)/)
  })

  it('hands its box to whoever needs to measure it', () => {
    const ref = createRef<HTMLDivElement>()
    render(<DeviceCell slide={SLIDE} theme="dark" ref={ref} />)
    expect(ref.current).toBe(screen.getByTestId('device-cell'))
  })

  it('takes extra classes for its size', () => {
    render(<DeviceCell slide={SLIDE} theme="dark" className="aspect-square" />)
    expect(screen.getByTestId('device-cell')).toHaveClass('aspect-square')
  })
})
