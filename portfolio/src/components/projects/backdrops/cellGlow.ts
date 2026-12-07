import type { CSSProperties } from 'react'
import type { Theme } from '../../../hooks/useTheme'
import type { Tint } from './backdropTypes'
import { backdropFor } from './projectBackdrops'

// The plain indigo of the old stage rings, for a project without a palette.
const NEUTRAL: Readonly<Record<Theme, { glow: Tint; corner: Tint }>> = {
  dark: { glow: { rgb: [99, 102, 241], alpha: 0.22 }, corner: { rgb: [34, 211, 238], alpha: 0.08 } },
  light: { glow: { rgb: [99, 102, 241], alpha: 0.1 }, corner: { rgb: [8, 145, 178], alpha: 0.06 } },
}

const rgba = ({ rgb, alpha }: Tint) => `rgba(${rgb.join(',')},${alpha})`

/**
 * A still glow behind a project's device still, in the colours of its
 * animated backdrop: what every cell shows while the live stage is elsewhere.
 */
export function cellGlowStyle(projectId: string, theme: Theme): CSSProperties {
  const palette = backdropFor(projectId)?.palettes[theme] ?? NEUTRAL[theme]
  return {
    backgroundImage: [
      `radial-gradient(58% 68% at 50% 55%, ${rgba(palette.glow)}, transparent 72%)`,
      `radial-gradient(42% 52% at 100% 100%, ${rgba(palette.corner)}, transparent 72%)`,
    ].join(', '),
  }
}
