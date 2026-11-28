import { describePair } from '../three/devices/devicePairs'
import type { DeviceSlide } from '../three/devices/deviceTypes'

/**
 * For browsers without WebGL: the still of the project's two devices, framed
 * like the 3D view, or the desktop screenshot alone when there is no still.
 */
export function ScreenshotFallback({ slide }: { readonly slide: DeviceSlide }) {
  if (slide.stillUrl) {
    return (
      <img
        src={slide.stillUrl}
        alt={`${slide.label} on ${describePair(slide.devices)}`}
        className="absolute inset-0 h-full w-full object-contain"
      />
    )
  }
  if (!slide.desktopUrl) return null
  return (
    <div className="absolute inset-0 flex items-center justify-center p-4">
      <img
        src={slide.desktopUrl}
        alt={`${slide.label} on desktop`}
        className="max-h-full max-w-full rounded-xl border border-indigo-500/25 shadow-2xl light:border-slate-900/10"
      />
    </div>
  )
}
