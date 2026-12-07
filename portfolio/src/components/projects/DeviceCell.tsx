import type { CSSProperties, Ref } from 'react'
import type { Theme } from '../../hooks/useTheme'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { cellGlowStyle } from './backdrops/cellGlow'
import { ScreenshotFallback } from './ScreenshotFallback'

interface DeviceCellProps {
  readonly slide: DeviceSlide
  readonly theme: Theme
  /** Size and shape, set by the layout (an aspect in the zigzag, a height in the deck). */
  readonly className?: string
  /** Extra inline style for a size Tailwind can't name, such as the zigzag's tunable aspect. */
  readonly style?: CSSProperties
  /** The box the live 3D stage measures to sit over this cell. */
  readonly ref?: Ref<HTMLDivElement>
}

/** A project's devices as a still on a glow in its own colours. The live stage covers it while the project is on screen. */
export function DeviceCell({ slide, theme, className = '', style, ref }: DeviceCellProps) {
  return (
    <div ref={ref} data-testid="device-cell" className={`relative overflow-hidden ${className}`} style={{ ...cellGlowStyle(slide.id, theme), ...style }}>
      <ScreenshotFallback slide={slide} />
    </div>
  )
}
