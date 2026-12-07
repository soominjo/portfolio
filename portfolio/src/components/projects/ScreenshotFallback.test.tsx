import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { ScreenshotFallback } from './ScreenshotFallback'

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

describe('ScreenshotFallback', () => {
  it("shows the still of the project's two devices when the 3D devices cannot", () => {
    render(<ScreenshotFallback slide={SLIDE} />)
    expect(screen.getByAltText('Flinki on a laptop and a phone')).toHaveAttribute('src', '/projects/devices/flinki.webp')
  })

  it('loads the still lazily, sized so nothing shifts when it arrives', () => {
    render(<ScreenshotFallback slide={SLIDE} />)
    const still = screen.getByAltText('Flinki on a laptop and a phone')
    expect(still).toHaveAttribute('loading', 'lazy')
    expect(still).toHaveAttribute('decoding', 'async')
    expect(still).toHaveAttribute('width', '1380')
    expect(still).toHaveAttribute('height', '900')
  })

  it('falls back to the desktop screenshot when the still fails to load', () => {
    render(<ScreenshotFallback slide={SLIDE} />)
    fireEvent.error(screen.getByAltText('Flinki on a laptop and a phone'))
    expect(screen.getByAltText('Flinki on desktop')).toHaveAttribute('src', '/projects/flinki.webp')
  })

  it('names the devices of every pair in the alt text', () => {
    render(<ScreenshotFallback slide={{ ...SLIDE, devices: 'pc+phone' }} />)
    expect(screen.getByAltText('Flinki on a desktop and a phone')).toBeInTheDocument()
  })

  it('falls back to the desktop screenshot when the pair has no still', () => {
    render(<ScreenshotFallback slide={{ ...SLIDE, stillUrl: null }} />)
    expect(screen.getByAltText('Flinki on desktop')).toHaveAttribute('src', '/projects/flinki.webp')
  })

  it('shows nothing when the project has neither a still nor a desktop screenshot', () => {
    const { container } = render(<ScreenshotFallback slide={{ ...SLIDE, stillUrl: null, desktopUrl: null }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
