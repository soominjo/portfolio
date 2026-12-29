import { dayNumber, weekdayOf } from '../../../../shared/lib/githubCalendar'
import type { ContributionDay, GitHubActivity } from '../../../../shared/types/github'

// What the GitHub Activity block works out from a calendar: its side numbers,
// where the month names go, which row each square sits on, and its wording.

export interface ActivityStats {
  /** Days the calendar covers. */
  readonly days: number
  /** Days with at least one contribution. */
  readonly activeDays: number
  /** The longest run of days in a row with a contribution. */
  readonly longestStreak: number
}

interface Run {
  readonly longest: number
  readonly current: number
  /** The day number of the day before, when it was active. */
  readonly lastActive: number | null
}

/** The side numbers. A streak runs on across a week boundary and ends at any day without a contribution. */
export function activityStats(activity: Pick<GitHubActivity, 'weeks'>): ActivityStats {
  const days = activity.weeks.flat()
  const run = days.reduce<Run>(
    ({ longest, current, lastActive }, day) => {
      const at = dayNumber(day.date)
      if (day.count === 0 || at === null) return { longest, current: 0, lastActive: null }
      const length = lastActive !== null && at === lastActive + 1 ? current + 1 : 1
      return { longest: Math.max(longest, length), current: length, lastActive: at }
    },
    { longest: 0, current: 0, lastActive: null },
  )
  return { days: days.length, activeDays: days.filter((day) => day.count > 0).length, longestStreak: run.longest }
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
// A month name needs about this many columns to be read without touching its neighbour or the edge.
const LABEL_ROOM_WEEKS = 3

export interface MonthLabel {
  /** The column the name sits over, from 0. */
  readonly week: number
  readonly name: string
}

/** The month a `YYYY-MM-DD` date is in, from 0. */
const monthOf = (date: string): number => Number(date.slice(5, 7)) - 1

/**
 * Where the month names go: over the first week that starts in each month, as
 * GitHub places them. A first name with the next one close behind it, and a
 * last name with the edge close behind it, are left out so none is crowded.
 */
export function monthLabels(weeks: GitHubActivity['weeks']): MonthLabel[] {
  const starts = weeks.flatMap((week, index) => {
    const month = monthOf(week[0].date)
    const changed = index === 0 || month !== monthOf(weeks[index - 1][0].date)
    return changed ? [{ week: index, name: MONTH_NAMES[month] }] : []
  })
  return starts.filter((label, index) => {
    const next = index === starts.length - 1 ? weeks.length : starts[index + 1].week
    const atAnEnd = index === 0 || index === starts.length - 1
    return !atAnEnd || next - label.week >= LABEL_ROOM_WEEKS
  })
}

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const

/**
 * A week as seven slots, Sunday first, each holding its day or null. Every day
 * goes by its own date, so a short first or last week keeps its squares on the
 * right rows.
 */
export function weekSlots(week: readonly ContributionDay[]): (ContributionDay | null)[] {
  return WEEKDAYS.map((weekday) => {
    const found = week.find((day) => {
      const at = dayNumber(day.date)
      return at !== null && weekdayOf(at) === weekday
    })
    return found ?? null
  })
}

/** "Dec 24, 2026" for a `YYYY-MM-DD` date or an ISO time: the day as written, in no one's time zone. */
export function formatDay(date: string): string {
  const [year, month, day] = date.slice(0, 10).split('-')
  return `${MONTH_NAMES[Number(month) - 1]} ${Number(day)}, ${year}`
}

/** What hovering a square says: "5 contributions · Dec 24, 2026". */
export function dayTip(day: ContributionDay): string {
  const count = day.count === 0 ? 'No contributions' : day.count === 1 ? '1 contribution' : `${formatCount(day.count)} contributions`
  return `${count} · ${formatDay(day.date)}`
}

/** A count with its thousands grouped: 1234 is "1,234". */
export function formatCount(value: number): string {
  return value.toLocaleString('en-US')
}
