import type { Project, ProjectCategory, ProjectType } from '../../../../shared/types/project'

const CATEGORY_LABELS: Readonly<Record<ProjectCategory, string>> = {
  engineering: 'Engineering',
  qa: 'QA Engineering',
}

/** "Engineering" or "QA Engineering", as the phone slides' index line says it. */
export function categoryLabel(category: ProjectCategory): string {
  return CATEGORY_LABELS[category]
}

const TYPE_LABELS: Readonly<Record<ProjectType, string>> = {
  internal: 'Internal System',
  external: 'External Project',
  personal: 'Personal Project',
}

// Longest titles, in characters, that still get the larger type sizes.
const LARGE_TITLE_MAX = 12
const MEDIUM_TITLE_MAX = 18

/** "External Project · Full-Stack Developer" */
export function metaLine(project: Pick<Project, 'type' | 'role'>): string {
  return `${TYPE_LABELS[project.type]} · ${project.role}`
}

/** Two-digit project number: 1 → "01". */
export function formatIndex(value: number): string {
  return String(value).padStart(2, '0')
}

/**
 * Type and spacing for where a panel sits: `regular` beside the devices in a
 * desktop row, `wide` in the two-column layout (tablet rows, phones held
 * sideways), `slide` on a phone deck slide (stepping down again on screens
 * 700px tall or less).
 */
export type PanelDensity = 'regular' | 'wide' | 'slide'

/**
 * A title's type scale: its panel's density, or `slide-wide` for the phone
 * slide's two columns when held sideways (under 520px tall, 560 to 719px wide).
 */
export type TitleScale = PanelDensity | 'slide-wide'

// Large, medium and small title scales, indexed by title length. A one-word
// large title (CADpractice) sets about 6.9 times its font size wide, so each
// step keeps it inside the narrowest column it meets: rows are 340px wide at
// 1024, 447px at 1280 and 514px at 1440; the two-column text is 316px at 720,
// then 288px at 768 once the side nav arrives, 304px at 800 and 336px at 864.
// An upright slide's column is the width less 48px: 272px at 320, so the large size steps to
// 36px under 340 wide and 32px under 300 (a folded Galaxy Fold is 280). The short-screen
// step stops at 300 wide, so no two sizes ever compete there.
// The sideways slide's column is 240px at 560 and 260px at 600, where "Talent Management"
// (10.77 times its size) must share a line. It only appears under 520px tall, so it keeps
// the short-screen sizes without a height variant that a width step would have to win against.
const TITLE_SIZES: Readonly<Record<TitleScale, readonly [string, string, string]>> = {
  regular: ['text-5xl xl:text-6xl min-[90rem]:text-7xl', 'text-4xl xl:text-5xl min-[90rem]:text-6xl', 'text-3xl sm:text-4xl xl:text-5xl'],
  wide: ['text-4xl tab:text-[40px] min-[54rem]:text-5xl', 'text-3xl tab:text-4xl', 'text-3xl tab:text-4xl'],
  slide: [
    'text-[42px] max-[340px]:text-[36px] max-[300px]:text-[32px] [@media(max-height:700px)_and_(min-width:300px)]:text-[36px]',
    'text-[32px] [@media(max-height:700px)]:text-[28px]',
    'text-[26px] [@media(max-height:700px)]:text-[24px]',
  ],
  'slide-wide': ['text-[36px] max-[600px]:text-[32px]', 'text-[28px]', 'text-[24px] max-[600px]:text-[22px]'],
}

/** Type scale for a project title, so long names still fit the panel. */
export function titleSizeClass(title: string, scale: TitleScale = 'regular'): string {
  const [large, medium, small] = TITLE_SIZES[scale]
  if (title.length <= LARGE_TITLE_MAX) return large
  if (title.length <= MEDIUM_TITLE_MAX) return medium
  return small
}

interface PanelSpacing {
  readonly index: string
  readonly meta: string
  readonly title: string
  readonly tagline: string
  readonly stack: string
  readonly button: string
}

const ROW_SPACING: PanelSpacing = { index: 'mb-4 sm:mb-5', meta: 'mb-3', title: 'mb-4', tagline: 'mb-6 text-base sm:text-lg', stack: 'mb-7', button: 'py-3' }

export const PANEL_SPACING: Readonly<Record<PanelDensity, PanelSpacing>> = {
  regular: ROW_SPACING,
  wide: ROW_SPACING,
  // Steps down on screens 700px tall or less. Every class is written in full: Tailwind
  // reads the source as text and never generates a class glued to a variable prefix.
  slide: {
    index: 'mb-3 [@media(max-height:700px)]:mb-2',
    meta: 'mb-2',
    title: 'mb-2.5 [@media(max-height:700px)]:mb-2',
    tagline: 'mb-4 text-[15px] [@media(max-height:700px)]:mb-3 [@media(max-height:700px)]:text-sm',
    stack: 'mb-5 [@media(max-height:700px)]:mb-3.5',
    button: 'py-3 [@media(max-height:700px)]:py-2.5',
  },
}
