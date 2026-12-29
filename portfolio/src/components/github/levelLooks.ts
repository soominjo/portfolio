import type { ContributionLevel } from '../../../../shared/types/github'

// How the contribution graph's squares look, shared by the graph and its key.

/** Every slot is a square with softly rounded corners, days and placeholders alike. */
export const SQUARE = 'aspect-square rounded-[22%]'

/**
 * The five shades, in the site's cyan: none, then GitHub's four quartiles. The
 * dark theme lights the squares up; the light theme uses a deeper cyan, which
 * reads on white.
 */
export const LEVEL_FILLS: Readonly<Record<ContributionLevel, string>> = {
  0: 'bg-slate-400/[0.22] light:bg-[#d5dbe6]',
  1: 'bg-cyan-400/[0.26] light:bg-cyan-600/[0.26]',
  2: 'bg-cyan-400/50 light:bg-cyan-600/50',
  3: 'bg-cyan-400/[0.76] light:bg-cyan-600/[0.76]',
  4: 'bg-cyan-400 light:bg-cyan-600',
}

/** The busiest days glow on the dark theme. */
export const TOP_LEVEL_GLOW = 'shadow-[0_0_6px_rgba(34,211,238,0.6)] light:shadow-none'

export const LEVELS: readonly ContributionLevel[] = [0, 1, 2, 3, 4]
