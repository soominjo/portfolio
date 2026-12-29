import { MotionConfig, motion, useInView, type Variants } from 'framer-motion'
import { useRef } from 'react'
import { GITHUB_PULL_REQUESTS } from '../../../../shared/data/githubProfile'
import { profile } from '../../../../shared/data/profile'
import type { GitHubActivity as Calendar } from '../../../../shared/types/github'
import { useGitHubActivity } from '../../hooks/useGitHubActivity'
import { FOCUS_RING } from '../layout/navConfig'
import { activityStats, formatCount, formatDay } from './activityStats'
import { ContributionGraph } from './ContributionGraph'
import { CountUp } from './CountUp'
import { LEVEL_FILLS, LEVELS, SQUARE } from './levelLooks'

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
}

const IN_VIEW = { once: true, margin: '-80px' } as const

// The total starts counting first; each side number follows the one before it.
const FIRST_COUNT_MS = 100
const NEXT_COUNT_MS = 120

const BIG_NUMBER = 'font-display leading-none font-extrabold tracking-[-0.02em] text-white light:text-slate-900'
const MUTED = 'text-slate-400 light:text-slate-600'

interface PullRequestCounts {
  readonly merged: number
  /** How many of the merged ones are on Flinki. */
  readonly mergedOnFlinki: number
  /** The day they were counted, as `YYYY-MM-DD`. */
  readonly asOf: string
}

interface GitHubActivityBlockProps {
  readonly activity: Calendar
  /** True when the calendar is the function's answer, false for the saved copy. */
  readonly live: boolean
  readonly pullRequests: PullRequestCounts
  readonly profileUrl: string
}

interface SideNumber {
  readonly value: number
  readonly label: string
  readonly note: string
}

const counted = (count: number, one: string, many: string): string => `${formatCount(count)} ${count === 1 ? one : many}`

/**
 * What the calendar counts and how fresh it is. A calendar without private
 * work says so, since the pull requests beside it are mostly in private
 * repositories and would otherwise seem to contradict the total.
 */
function sourceNote(activity: Calendar, live: boolean): string {
  const scope = activity.includesPrivate ? 'Includes private work' : 'Public repositories only'
  const freshness = live ? 'Refreshed from GitHub every few hours' : `As of ${formatDay(activity.fetchedAt)}`
  return `${scope} · ${freshness}`
}

/**
 * The GitHub year: the total, the contribution graph, and three numbers beside
 * it (below it on narrow screens). Nothing here fetches; it draws what it is
 * given, so the tests can hand it any calendar.
 */
export function GitHubActivityBlock({ activity, live, pullRequests, profileUrl }: GitHubActivityBlockProps) {
  const bandRef = useRef<HTMLDivElement>(null)
  // The numbers count up and the graph fades in once the band scrolls into view.
  const inView = useInView(bandRef, IN_VIEW)
  const stats = activityStats(activity)
  const totalWords = activity.total === 1 ? 'contribution in the last year' : 'contributions in the last year'

  const side: readonly SideNumber[] = [
    {
      value: pullRequests.merged,
      label: 'Pull requests merged',
      // Counted by hand, so it carries its own date: the calendar beside it may be live.
      note: `${formatCount(pullRequests.mergedOnFlinki)} on Flinki · as of ${formatDay(pullRequests.asOf)}`,
    },
    { value: stats.activeDays, label: 'Active days', note: `of the last ${formatCount(stats.days)}` },
    { value: stats.longestStreak, label: 'Longest streak', note: 'days in a row with a contribution' },
  ]

  return (
    // Under reduced motion, framer drops the movement and keeps the fades.
    <MotionConfig reducedMotion="user">
      <div className="mb-24">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={IN_VIEW}
          className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3"
        >
          <div>
            <p className="mb-3 font-mono-label text-xs tracking-[0.25em] text-indigo-400 uppercase light:text-indigo-600">
              {'// github.activity'}
            </p>
            <h3 className="font-display text-3xl font-bold text-white sm:text-4xl light:text-slate-900">GitHub Activity</h3>
          </div>
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`font-mono-label text-xs font-medium whitespace-nowrap text-cyan-400 hover:underline light:text-cyan-700 ${FOCUS_RING}`}
          >
            {profileUrl.replace(/^https?:\/\//, '')}
            <span aria-hidden="true"> ↗</span> <span className="sr-only">(opens in a new tab)</span>
          </a>
        </motion.div>

        <div ref={bandRef} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_210px] lg:items-start lg:gap-10">
          <div className="min-w-0">
            <p data-testid="github-total" className={`mb-4 text-[14.5px] ${MUTED}`}>
              <b className={`mr-1.5 text-[28px] lg:text-[32px] ${BIG_NUMBER}`}>
                <CountUp value={activity.total} play={inView} delayMs={FIRST_COUNT_MS} />
              </b>{' '}
              {totalWords}
            </p>

            <ContributionGraph
              weeks={activity.weeks}
              label={`${formatCount(activity.total)} ${totalWords}, on ${counted(stats.activeDays, 'day', 'days')}`}
              shown={inView}
            />

            <p className={`mt-3 flex max-w-230 flex-wrap justify-between gap-x-4 gap-y-2 font-mono-label text-[10.5px] leading-normal ${MUTED}`}>
              <span data-testid="github-source">{sourceNote(activity, live)}</span>
              <span aria-hidden="true" className="inline-flex items-center gap-1 whitespace-nowrap">
                <span>Less</span>
                {LEVELS.map((level) => (
                  <span key={level} data-level={level} className={`w-2.5 ${SQUARE} ${LEVEL_FILLS[level]}`} />
                ))}
                <span>More</span>
              </span>
            </p>
          </div>

          <ul aria-label="GitHub numbers" className="grid grid-cols-3 gap-2.5 lg:grid-cols-1 lg:gap-4.5">
            {side.map((item, index) => (
              <li key={item.label} className="border-l border-indigo-500/20 pl-2.5 lg:pl-4 light:border-indigo-500/30">
                <b className={`block text-[22px] lg:text-[28px] ${BIG_NUMBER}`}>
                  <CountUp value={item.value} play={inView} delayMs={FIRST_COUNT_MS + (index + 1) * NEXT_COUNT_MS} />
                </b>{' '}
                <span className="mt-1.75 block font-mono-label text-[9px] leading-[1.4] font-medium tracking-widest text-indigo-400 uppercase lg:text-[10.5px] lg:tracking-[0.16em] light:text-indigo-600">
                  {item.label}
                </span>{' '}
                <small className={`mt-0.75 block text-[11.5px] leading-[1.4] lg:text-[12.5px] ${MUTED}`}>{item.note}</small>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </MotionConfig>
  )
}

/**
 * The owner's GitHub year in the Experience section: the saved copy at once,
 * then the live answer when the site's function gives one.
 */
export function GitHubActivity() {
  const { activity, live } = useGitHubActivity()
  return (
    <GitHubActivityBlock activity={activity} live={live} pullRequests={GITHUB_PULL_REQUESTS} profileUrl={profile.githubUrl} />
  )
}
