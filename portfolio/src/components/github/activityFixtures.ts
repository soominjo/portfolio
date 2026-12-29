import type { CalendarPostResponse } from '../../../../shared/lib/githubCalendar'
import type { ContributionDay, ContributionLevel, GitHubActivity } from '../../../../shared/types/github'

// Calendars for the GitHub activity tests, built with their own date sums so
// the tests never check the code against itself.

const DAY_MS = 24 * 60 * 60 * 1000

/** The `YYYY-MM-DD` date a number of days after `start`. */
export function dayAfter(start: string, days: number): string {
  return new Date(Date.parse(`${start}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

const isSunday = (date: string): boolean => new Date(`${date}T00:00:00Z`).getUTCDay() === 0

function levelFor(count: number): ContributionLevel {
  if (count === 0) return 0
  if (count < 3) return 1
  if (count < 6) return 2
  if (count < 10) return 3
  return 4
}

/**
 * Consecutive days from `start`, one per count, split the way GitHub splits
 * them: a new week every Sunday, so the first and last weeks may be short.
 */
export function weeksFrom(start: string, counts: readonly number[]): ContributionDay[][] {
  return counts.reduce<ContributionDay[][]>((weeks, count, index) => {
    const day: ContributionDay = { date: dayAfter(start, index), count, level: levelFor(count) }
    if (weeks.length === 0 || isSunday(day.date)) return [...weeks, [day]]
    return [...weeks.slice(0, -1), [...weeks[weeks.length - 1], day]]
  }, [])
}

/** A calendar of consecutive days from `start`, read on 2026-12-24. */
export function activityFrom(start: string, counts: readonly number[], overrides: Partial<GitHubActivity> = {}): GitHubActivity {
  return {
    login: 'soominjo',
    total: counts.reduce((sum, count) => sum + count, 0),
    includesPrivate: false,
    weeks: weeksFrom(start, counts),
    fetchedAt: '2026-12-24T03:00:00.000Z',
    ...overrides,
  }
}

/**
 * Thursday 3 to Thursday 24 December 2026, for the tests that draw a calendar:
 * a first week of 3 days, two whole weeks, and a last week of 5 days. It holds
 * 45 contributions on 12 of its 22 days, its longest streak is 3 days (the
 * 14th to the 16th), and every level from 0 to 4 is in it.
 */
export const SAMPLE_COUNTS: readonly number[] = [3, 0, 5, 1, 0, 0, 12, 2, 0, 4, 0, 7, 1, 1, 0, 0, 0, 2, 6, 0, 0, 1]
export const SAMPLE_ACTIVITY: GitHubActivity = activityFrom('2026-12-03', SAMPLE_COUNTS)

/** A day as GitHub's GraphQL API names its fields. */
export interface RawDay {
  readonly date: unknown
  readonly contributionCount: unknown
  readonly contributionLevel: unknown
}

const LEVEL_NAMES = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'] as const

/** The weeks as GitHub's GraphQL API sends them. */
export function rawWeeks(weeks: readonly (readonly ContributionDay[])[]): RawDay[][] {
  return weeks.map((week) => week.map((day) => ({ date: day.date, contributionCount: day.count, contributionLevel: LEVEL_NAMES[day.level] })))
}

interface AnswerFields {
  readonly login?: unknown
  readonly total?: unknown
  /** Contributions GitHub counts but keeps private: above zero only when the owner shares them. */
  readonly restricted?: unknown
}

/** The answer GitHub's GraphQL API gives to CONTRIBUTIONS_QUERY for these weeks. */
export function githubAnswer(weeks: readonly (readonly RawDay[])[], { login = 'soominjo', total = 0, restricted = 0 }: AnswerFields = {}): unknown {
  return {
    data: {
      user: {
        login,
        contributionsCollection: {
          restrictedContributionsCount: restricted,
          contributionCalendar: {
            totalContributions: total,
            weeks: weeks.map((contributionDays) => ({ contributionDays })),
          },
        },
      },
    },
  }
}

/** GitHub's answer for a calendar, as the API would send it. */
export function answerFor(activity: GitHubActivity, restricted = 0): unknown {
  return githubAnswer(rawWeeks(activity.weeks), { login: activity.login, total: activity.total, restricted })
}

/**
 * GitHub's HTTP reply carrying a payload. `scopes` is its X-OAuth-Scopes
 * header: '' for a classic token with no scopes, null when it sends none.
 */
export function githubSays(payload: unknown, status = 200, scopes: string | null = ''): CalendarPostResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => (name.toLowerCase() === 'x-oauth-scopes' ? scopes : null) },
    json: async () => payload,
  }
}
