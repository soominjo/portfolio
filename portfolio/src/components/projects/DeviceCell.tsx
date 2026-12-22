import { useInView } from 'framer-motion'
import { useRef, type CSSProperties, type Ref } from 'react'
import type { Theme } from '../../hooks/useTheme'
import type { DeviceSlide } from '../three/devices/deviceTypes'
import { cellGlowStyle } from './backdrops/cellGlow'
import { ScreenshotFallback } from './ScreenshotFallback'

interface DeviceCellProps {
  readonly slide: DeviceSlide
  readonly theme: Theme
  /** True while the live 3D stage shows over this cell: the still hides, so the two never double up. */
  readonly covered?: boolean
  /** Starts the still's float half a cycle on, so neighbouring rows don't rise and fall together. */
  readonly floatLate?: boolean
  /** Size and shape, set by the layout. */
  readonly className?: string
  /** Extra inline style for a size Tailwind can't name, such as the list's tunable aspect. */
  readonly style?: CSSProperties
  /** The box the live 3D stage measures to sit over this cell. */
  readonly ref?: Ref<HTMLDivElement>
}

// The still waits out the stage's 200ms fade-in before it goes, and comes back at once when the stage leaves.
const STILL_COVERED = 'opacity-0 transition-opacity delay-200 duration-150 motion-reduce:transition-none'
const STILL_SHOWN = 'opacity-100 transition-none'

function floatClass(floating: boolean, late: boolean): string {
  if (!floating) return ''
  return late ? 'still-float still-float-late' : 'still-float'
}

/**
 * A project's devices as a still on a glow in its own colours. The still
 * floats (index.css) while the cell is on screen, and hides while the live
 * stage covers the cell.
 */
export function DeviceCell({ slide, theme, covered = false, floatLate = false, className = '', style, ref }: DeviceCellProps) {
  const stillRef = useRef<HTMLDivElement>(null)
  const onScreen = useInView(stillRef)
  return (
    <div ref={ref} data-testid="device-cell" className={`relative overflow-hidden ${className}`} style={{ ...cellGlowStyle(slide.id, theme), ...style }}>
      <div
        ref={stillRef}
        data-testid="device-still"
        className={`absolute inset-0 ${covered ? STILL_COVERED : STILL_SHOWN} ${floatClass(onScreen, floatLate)}`}
      >
        <ScreenshotFallback slide={slide} />
      </div>
    </div>
  )
}
