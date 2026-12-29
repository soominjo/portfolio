import type { ContributionLevel, GitHubActivity } from '../types/github'

// Asks GitHub for a contribution calendar, reads it and checks its shape. The
// server function and the snapshot script ask in the one way (requestCalendar),
// so neither can take a token or an answer the other would refuse, and they
// and the page share the one check (isGitHubActivity), so nothing is drawn
// that has not passed it. This file compiles for the browser and for the
// function (CommonJS, ES2020), so it uses no Node or DOM names, and it imports
// nothing at run time: Node runs the snapshot script's TypeScript as it is,
// and would not find an import without its file ending.

export const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql'

/** The calendar a GitHub profile draws. The account is a variable, never pasted into the text. */
export const CONTRIBUTIONS_QUERY = `query ($login: String!) {
  user(login: $login) {
    login
    contributionsCollection {
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}`

// A year is 53 weeks, or 54 when a leap year starts on a Saturday.
const MAX_WEEKS = 54
const DAYS_IN_WEEK = 7
// Far above any real day: it only keeps a broken answer from being drawn.
const MAX_DAY_COUNT = 10000
const MAX_TOTAL = MAX_WEEKS * DAYS_IN_WEEK * MAX_DAY_COUNT
const MAX_LEVEL = 4
const DAY_MS = 24 * 60 * 60 * 1000
// 1970-01-01, day number 0, was a Thursday.
const EPOCH_WEEKDAY = 4

const LEVELS: ReadonlyMap<unknown, ContributionLevel> = new Map<unknown, ContributionLevel>([
  ['NONE', 0],
  ['FIRST_QUARTILE', 1],
  ['SECOND_QUARTILE', 2],
  ['THIRD_QUARTILE', 3],
  ['FOURTH_QUARTILE', 4],
])

// How a classic personal access token starts.
const CLASSIC_TOKEN_PREFIX = 'ghp_'
// Where GitHub lists the scopes of the classic token that asked.
const SCOPES_HEADER = 'x-oauth-scopes'
const NOT_A_CLASSIC_TOKEN = 'The GitHub token is not a classic personal access token (those start with ghp_), so its scopes cannot be checked and it was not sent'
const UNREADABLE_ERROR = 'no message given'
const MAX_FAILURE_LENGTH = 300

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const READ_AT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/
// A GitHub login: letters, digits and hyphens, 39 at most.
const LOGIN_PATTERN = /^[A-Za-z\d][A-Za-z\d-]{0,38}$/

/** Whether two GitHub logins name one account: GitHub ignores their capitals. */
export function sameLogin(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase()
}

/** Days since 1970-01-01 for a `YYYY-MM-DD` date, or null when the text is not a real day. */
export function dayNumber(date: string): number | null {
  const match = DATE_PATTERN.exec(date)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const time = Date.UTC(year, month - 1, day)
  const back = new Date(time)
  // Date.UTC rolls an impossible day over (30 February becomes 2 March).
  if (back.getUTCFullYear() !== year || back.getUTCMonth() !== month - 1 || back.getUTCDate() !== day) return null
  return time / DAY_MS
}

/** The weekday of a day number: 0 for Sunday to 6 for Saturday. */
export function weekdayOf(day: number): number {
  return (((day + EPOCH_WEEKDAY) % DAYS_IN_WEEK) + DAYS_IN_WEEK) % DAYS_IN_WEEK
}

/** The Sunday-to-Saturday week a day number falls in, counted from 1970. */
function weekOf(day: number): number {
  return Math.floor((day + EPOCH_WEEKDAY) / DAYS_IN_WEEK)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A whole number from 0 to `max`. */
function isCount(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max
}

/** The day number of a well-formed day, or null. */
function checkedDay(value: unknown): number | null {
  if (!isRecord(value)) return null
  const { date, count, level } = value
  if (typeof date !== 'string' || !isCount(count, MAX_DAY_COUNT) || !isCount(level, MAX_LEVEL)) return null
  return dayNumber(date)
}

/** The day numbers of a week of 1 to 7 well-formed days that fall in one Sunday-to-Saturday week, or null. */
function checkedWeek(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > DAYS_IN_WEEK) return null
  const days = value.map(checkedDay).filter((day): day is number => day !== null)
  if (days.length !== value.length) return null
  return days.every((day) => weekOf(day) === weekOf(days[0])) ? days : null
}

/**
 * True for 1 to 54 well-formed weeks whose days run forward without repeats.
 * The graph relies on it: each square goes on its weekday's row, in its week's
 * column.
 */
function areWeeks(value: unknown): boolean {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_WEEKS) return false
  const weeks = value.map(checkedWeek).filter((week): week is number[] => week !== null)
  if (weeks.length !== value.length) return false
  const days = weeks.flat()
  return days.every((day, index) => index === 0 || day > days[index - 1])
}

/** Whether a value is a calendar this site can draw. Every reader of GitHub's data shares this check. */
export function isGitHubActivity(value: unknown): value is GitHubActivity {
  if (!isRecord(value)) return false
  const { login, total, includesPrivate, weeks, fetchedAt } = value
  return (
    typeof login === 'string' &&
    LOGIN_PATTERN.test(login) &&
    isCount(total, MAX_TOTAL) &&
    typeof includesPrivate === 'boolean' &&
    typeof fetchedAt === 'string' &&
    READ_AT_PATTERN.test(fetchedAt) &&
    !Number.isNaN(Date.parse(fetchedAt)) &&
    areWeeks(weeks)
  )
}

function field(value: unknown, key: string): unknown {
  return isRecord(value) ? value[key] : undefined
}

/** A day in this site's names. A level GitHub did not name stays undefined, and fails the check. */
function toDay(raw: unknown): unknown {
  return {
    date: field(raw, 'date'),
    count: field(raw, 'contributionCount'),
    level: LEVELS.get(field(raw, 'contributionLevel')),
  }
}

function toWeek(raw: unknown): unknown {
  const days = field(raw, 'contributionDays')
  return Array.isArray(days) && days.length <= DAYS_IN_WEEK ? days.map(toDay) : null
}

/**
 * GitHub's answer to CONTRIBUTIONS_QUERY as a calendar, or null when any part
 * of it is missing or out of bounds. `fetchedAt` is when the answer was read.
 */
export function parseContributions(payload: unknown, fetchedAt: string): GitHubActivity | null {
  const user = field(field(payload, 'data'), 'user')
  const collection = field(user, 'contributionsCollection')
  const calendar = field(collection, 'contributionCalendar')
  const restricted = field(collection, 'restrictedContributionsCount')
  const weeks = field(calendar, 'weeks')
  if (!isCount(restricted, MAX_TOTAL) || !Array.isArray(weeks) || weeks.length > MAX_WEEKS) return null
  const activity: unknown = {
    login: field(user, 'login'),
    total: field(calendar, 'totalContributions'),
    includesPrivate: restricted > 0,
    weeks: weeks.map(toWeek),
    fetchedAt,
  }
  return isGitHubActivity(activity) ? activity : null
}

/**
 * The first message in a GraphQL answer's `errors`, or null when it lists
 * none. GraphQL can send errors beside data, so an answer is only whole when
 * this is null.
 */
export function graphqlError(payload: unknown): string | null {
  const errors = field(payload, 'errors')
  if (errors === undefined || errors === null) return null
  if (!Array.isArray(errors)) return UNREADABLE_ERROR
  if (errors.length === 0) return null
  const message = field(errors[0], 'message')
  return typeof message === 'string' ? message : UNREADABLE_ERROR
}

/** The request sent to GitHub. `fetch` takes it as it is. */
export interface CalendarPostInit {
  readonly method: 'POST'
  readonly headers: Readonly<Record<string, string>>
  readonly body: string
}

/** The part of GitHub's reply that is read. A `fetch` Response fits. */
export interface CalendarPostResponse {
  readonly ok: boolean
  readonly status: number
  readonly headers: { get(name: string): string | null }
  json(): Promise<unknown>
}

export interface CalendarRequest {
  /** The one account the calendar is asked for. */
  readonly login: string
  /** A classic personal access token with no scopes. */
  readonly token: string
  /** GitHub turns away requests that do not name their client. */
  readonly clientName: string
  /** When the answer is read: it becomes the calendar's `fetchedAt`. */
  readonly readAt: string
  post(url: string, init: CalendarPostInit): Promise<CalendarPostResponse>
}

/** The calendar, or one line saying why there is none. The line never carries the token. */
export type CalendarResult = { readonly activity: GitHubActivity } | { readonly failure: string }

type Attempt<T> = { readonly value: T } | { readonly thrown: unknown }

async function attempt<T>(run: () => Promise<T>): Promise<Attempt<T>> {
  try {
    return { value: await run() }
  } catch (thrown: unknown) {
    return { thrown }
  }
}

function describeThrown(thrown: unknown): string {
  if (thrown instanceof Error) return `${thrown.name}: ${thrown.message}`
  return typeof thrown === 'string' ? thrown : 'unknown error'
}

/**
 * Asks GitHub for one account's calendar. The token must be one that reads
 * only what any visitor to the profile sees:
 *
 * - a classic token, since GitHub lists a classic token's scopes on every
 *   answer and a fine-grained one's nowhere, so no other kind is sent;
 * - with no scopes: any scope is more than this needs, and `read:user` would
 *   add private contributions to a calendar GitHub shows no visitor.
 *
 * An answer is used only when it lists no errors, passes the shape check and
 * is for the account that was asked for.
 */
export async function requestCalendar(request: CalendarRequest): Promise<CalendarResult> {
  const { login, token } = request
  if (!token.startsWith(CLASSIC_TOKEN_PREFIX)) return { failure: NOT_A_CLASSIC_TOKEN }
  // Whatever GitHub or the network put in the line, the token is taken out of it.
  // It comes out before the line is cut: cut first, and a piece of it could be left at the end.
  const fail = (detail: string): CalendarResult => ({ failure: detail.split(token).join('[token]').slice(0, MAX_FAILURE_LENGTH) })

  const sent = await attempt(() =>
    request.post(GITHUB_GRAPHQL_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': request.clientName },
      body: JSON.stringify({ query: CONTRIBUTIONS_QUERY, variables: { login } }),
    }),
  )
  if ('thrown' in sent) return fail(`The request to GitHub failed: ${describeThrown(sent.thrown)}`)
  const response = sent.value
  if (!response.ok) return fail(`GitHub answered ${response.status}`)
  const scopes = response.headers.get(SCOPES_HEADER)?.trim()
  if (scopes) return fail(`The GitHub token carries scopes (${scopes}); it must have none`)

  const read = await attempt(() => response.json())
  // The parser's own message is left out: it quotes the text it choked on.
  if ('thrown' in read) return fail("GitHub's answer was not JSON")
  const refused = graphqlError(read.value)
  if (refused !== null) return fail(`GitHub answered with an error: ${refused}`)

  const activity = parseContributions(read.value, request.readAt)
  if (!activity) return fail("GitHub's answer held no calendar")
  // Another account's calendar would pass the shape check, so it is refused by name.
  if (!sameLogin(activity.login, login)) return fail("GitHub's answer was for another account")
  return { activity }
}
