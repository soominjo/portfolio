import { useState } from 'react'
import { STILL_SIZE } from '../../stills/stillSpec'
import { describePair } from '../three/devices/devicePairs'
import type { DeviceSlide } from '../three/devices/deviceTypes'

function DesktopShot({ slide }: { readonly slide: DeviceSlide }) {
  if (!slide.desktopUrl) return null
  return (
    <div className="absolute inset-0 flex items-center justify-center p-4">
      <img
        src={slide.desktopUrl}
        alt={`${slide.label} on desktop`}
        loading="lazy"
        decoding="async"
        className="max-h-full max-w-full rounded-xl border border-indigo-500/25 shadow-2xl light:border-slate-900/10"
      />
    </div>
  )
}

function Still({ slide, stillUrl }: { readonly slide: DeviceSlide; readonly stillUrl: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <DesktopShot slide={slide} />
  return (
    <img
      src={stillUrl}
      alt={`${slide.label} on ${describePair(slide.devices)}`}
      loading="lazy"
      decoding="async"
      width={STILL_SIZE.width}
      height={STILL_SIZE.height}
      onError={() => setFailed(true)}
      className="absolute inset-0 h-full w-full object-contain"
    />
  )
}

/**
 * The still of the project's two devices, framed like the 3D view: what every
 * project off screen shows, and what all of them show without WebGL. It loads
 * lazily, sized so nothing shifts, and falls back to the desktop screenshot
 * alone when there is no still or it fails to load.
 */
export function ScreenshotFallback({ slide }: { readonly slide: DeviceSlide }) {
  if (slide.stillUrl) return <Still key={slide.stillUrl} slide={slide} stillUrl={slide.stillUrl} />
  return <DesktopShot slide={slide} />
}
