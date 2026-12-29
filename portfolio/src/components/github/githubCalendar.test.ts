import { describe, expect, it, vi } from 'vitest'
import {
  CONTRIBUTIONS_QUERY,
  dayNumber,
  GITHUB_GRAPHQL_URL,
  graphqlError,
  isGitHubActivity,
  parseContributions,
  requestCalendar,
  sameLogin,
  type CalendarRequest,
} from '../../../../shared/lib/githubCalendar'
import { activityFrom, answerFor, githubAnswer, githubSays, rawWeeks, weeksFrom, type RawDay } from './activityFixtures'

const READ_AT = '2026-12-24T03:00:00.000Z'
// Stands in for the secret: it starts as a classic token does, and is nothing like one after that.
const TOKEN = 'ghp_stand-in-for-tests'

// 2026-12-06 is a Sunday, so these fourteen days make two full weeks.
const TWO_WEEKS = activityFrom('2026-12-06', [0, 1, 3, 6, 10, 0, 2, 4, 0, 0, 12, 1, 0, 5])

/** The two-week calendar as GitHub sends it, with one day's fields replaced. */
function withDay(week: number, day: number, change: Partial<RawDay>): RawDay[][] {
  return rawWeeks(TWO_WEEKS.weeks).map((days, w) => days.map((raw, d) => (w === week && d === day ? { ...raw, ...change } : raw)))
}

describe('the question asked of GitHub', () => {
  it('goes to the GraphQL API', () => {
    expect(GITHUB_GRAPHQL_URL).toBe('https://api.github.com/graphql')
  })

  it('asks for one account by variable, never by a name pasted into the query', () => {
    expect(CONTRIBUTIONS_QUERY).toContain('query ($login: String!)')
    expect(CONTRIBUTIONS_QUERY).toContain('user(login: $login)')
  })

  it('asks for the calendar, its total and the private count', () => {
    for (const field of ['login', 'restrictedContributionsCount', 'totalContributions', 'contributionDays', 'date', 'contributionCount', 'contributionLevel']) {
      expect(CONTRIBUTIONS_QUERY, field).toContain(field)
    }
  })
})

describe('parseContributions', () => {
  it("reads GitHub's answer into weeks of days", () => {
    const activity = parseContributions(answerFor(TWO_WEEKS), READ_AT)
    expect(activity).toEqual(TWO_WEEKS)
    expect(activity?.total).toBe(44)
    expect(activity?.login).toBe('soominjo')
    expect(activity?.weeks.map((week) => week.length)).toEqual([7, 7])
    // NONE, FIRST_QUARTILE … FOURTH_QUARTILE become 0 to 4.
    expect(activity?.weeks[0].slice(0, 5).map((day) => day.level)).toEqual([0, 1, 2, 3, 4])
    expect(activity?.fetchedAt).toBe(READ_AT)
  })

  it('says private work is counted only when GitHub reports some', () => {
    expect(parseContributions(answerFor(TWO_WEEKS, 0), READ_AT)?.includesPrivate).toBe(false)
    expect(parseContributions(answerFor(TWO_WEEKS, 1395), READ_AT)?.includesPrivate).toBe(true)
  })

  it('keeps a first week that starts mid-week short', () => {
    // 2026-12-10 is a Thursday: three days, then a full week.
    const midWeek = activityFrom('2026-12-10', [1, 0, 2, 0, 0, 3, 0, 0, 1, 0])
    const activity = parseContributions(answerFor(midWeek), READ_AT)
    expect(activity?.weeks.map((week) => week.length)).toEqual([3, 7])
    expect(activity?.weeks[0].map((day) => day.date)).toEqual(['2026-12-10', '2026-12-11', '2026-12-12'])
  })

  it('takes a full year of 53 weeks, and the 54 a leap year can reach', () => {
    const year = activityFrom('2025-12-21', new Array<number>(53 * 7).fill(1))
    expect(parseContributions(answerFor(year), READ_AT)?.weeks).toHaveLength(53)
    const longest = activityFrom('2025-12-21', new Array<number>(54 * 7).fill(0))
    expect(parseContributions(answerFor(longest), READ_AT)?.weeks).toHaveLength(54)
  })

  it('takes a year with nothing in it', () => {
    const empty = activityFrom('2026-12-06', new Array<number>(14).fill(0))
    expect(parseContributions(answerFor(empty), READ_AT)?.total).toBe(0)
  })

  it('rejects what it cannot trust', () => {
    const [first, second] = rawWeeks(TWO_WEEKS.weeks)
    const untrusted: Readonly<Record<string, unknown>> = {
      nothing: null,
      'a string': 'soominjo',
      'errors with no data': { errors: [{ message: 'Bad credentials' }] },
      'a missing account': { data: { user: null } },
      'no calendar': { data: { user: { login: 'soominjo', contributionsCollection: {} } } },
      'a level name it does not know': githubAnswer(withDay(0, 1, { contributionLevel: 'FIFTH_QUARTILE' })),
      'a level name off the prototype': githubAnswer(withDay(0, 1, { contributionLevel: 'constructor' })),
      'a negative count': githubAnswer(withDay(0, 1, { contributionCount: -1 })),
      'a fractional count': githubAnswer(withDay(0, 1, { contributionCount: 1.5 })),
      'a count sent as text': githubAnswer(withDay(0, 1, { contributionCount: '3' })),
      'a count no day could have': githubAnswer(withDay(0, 1, { contributionCount: 10001 })),
      'a date in another format': githubAnswer(withDay(0, 1, { date: '12/07/2026' })),
      'a date that is not a day': githubAnswer(withDay(0, 1, { date: '2026-02-30' })),
      'a date that is not text': githubAnswer(withDay(0, 1, { date: 20261207 })),
      'dates out of order': githubAnswer([[first[1], first[0], ...first.slice(2)], second]),
      'the same day twice': githubAnswer([[first[0], first[0], ...first.slice(2)], second]),
      'a week of 8 days': githubAnswer([[...first, second[0]], second.slice(1)]),
      'a week that runs past Saturday': githubAnswer([first.slice(0, 6), [first[6], ...second.slice(0, 5)], second.slice(5)]),
      'no weeks': githubAnswer([]),
      'an empty week': githubAnswer([first, []]),
      '55 weeks': githubAnswer(rawWeeks(weeksFrom('2025-12-21', new Array<number>(55 * 7).fill(0)))),
      'weeks that are not lists': { data: { user: { login: 'soominjo', contributionsCollection: { restrictedContributionsCount: 0, contributionCalendar: { totalContributions: 0, weeks: [{ contributionDays: 'none' }] } } } } },
      'a day that is not an object': githubAnswer([[first[0], null as unknown as RawDay], second]),
      'a name that is no GitHub login': githubAnswer([first, second], { login: 'not a login!' }),
      'a missing name': githubAnswer([first, second], { login: null }),
      'a negative total': githubAnswer([first, second], { total: -1 }),
      'a fractional total': githubAnswer([first, second], { total: 44.5 }),
      'a private count that is not a number': githubAnswer([first, second], { restricted: 'many' }),
      'a negative private count': githubAnswer([first, second], { restricted: -5 }),
    }
    for (const [fault, payload] of Object.entries(untrusted)) {
      expect(parseContributions(payload, READ_AT), fault).toBeNull()
    }
  })

  it('rejects a reading time that is not a date', () => {
    expect(parseContributions(answerFor(TWO_WEEKS), 'just now')).toBeNull()
  })
})

describe('graphqlError', () => {
  it('finds none in an answer that lists none', () => {
    for (const payload of [answerFor(TWO_WEEKS), { data: null }, { errors: [] }, { errors: null }, null, 'text']) {
      expect(graphqlError(payload), JSON.stringify(payload)).toBeNull()
    }
  })

  it('gives the first message', () => {
    expect(graphqlError({ data: null, errors: [{ message: 'Bad credentials' }, { message: 'A second one' }] })).toBe('Bad credentials')
  })

  it('still counts an error it cannot read', () => {
    for (const errors of [[{}], [null], ['text'], [{ message: 404 }], 'text', { message: 'not a list' }]) {
      expect(graphqlError({ errors }), JSON.stringify(errors)).toBe('no message given')
    }
  })
})

// The function is tested through its handler (githubActivityHandler.test.ts).
// These are the things the snapshot script leans on when it asks by itself.
describe('requestCalendar', () => {
  const ask = (overrides: Partial<CalendarRequest> = {}) =>
    requestCalendar({
      login: 'soominjo',
      token: TOKEN,
      clientName: 'calendar-tests',
      readAt: READ_AT,
      post: async () => githubSays(answerFor(TWO_WEEKS)),
      ...overrides,
    })

  it('gives the calendar, read at the time it was told', async () => {
    expect(await ask()).toEqual({ activity: TWO_WEEKS })
  })

  it('names its caller to GitHub and sends the token nowhere but the Authorization header', async () => {
    const post = vi.fn<CalendarRequest['post']>(async () => githubSays(answerFor(TWO_WEEKS)))
    await ask({ post })

    const [url, init] = post.mock.calls[0]
    expect(url).toBe(GITHUB_GRAPHQL_URL)
    expect(init.headers['User-Agent']).toBe('calendar-tests')
    expect(init.headers.Authorization).toBe(`Bearer ${TOKEN}`)
    expect(init.body).not.toContain(TOKEN)
  })

  it('does not send a token that is not a classic one', async () => {
    for (const unfit of ['github_pat_stand-in', 'gho_stand-in', '']) {
      const post = vi.fn<CalendarRequest['post']>(async () => githubSays(answerFor(TWO_WEEKS)))
      const result = await ask({ token: unfit, post })

      expect(result, unfit).toEqual({ failure: expect.stringMatching(/not a classic personal access token/) })
      expect(post, unfit).not.toHaveBeenCalled()
    }
  })

  it('refuses a token with scopes, an answer with errors, and another account', async () => {
    const failures: Readonly<Record<string, CalendarRequest['post']>> = {
      'The GitHub token carries scopes (repo); it must have none': async () => githubSays(answerFor(TWO_WEEKS), 200, 'repo'),
      'GitHub answered with an error: Timed out': async () => githubSays({ ...(answerFor(TWO_WEEKS) as Record<string, unknown>), errors: [{ message: 'Timed out' }] }),
      "GitHub's answer was for another account": async () => githubSays(answerFor({ ...TWO_WEEKS, login: 'someone-else' })),
      'GitHub answered 401': async () => githubSays({ message: 'Bad credentials' }, 401),
    }
    for (const [failure, post] of Object.entries(failures)) {
      expect(await ask({ post }), failure).toEqual({ failure })
    }
  })

  it('takes the token out of whatever went wrong, and keeps the line short', async () => {
    const result = await ask({
      post: async () => {
        throw new Error(`connect failed with Bearer ${TOKEN} `.repeat(40))
      },
    })

    expect('failure' in result && result.failure).toMatch(/^The request to GitHub failed: Error: connect failed with Bearer \[token\]/)
    expect(JSON.stringify(result)).not.toContain(TOKEN)
    expect('failure' in result && result.failure.length).toBeLessThanOrEqual(300)
  })

  // Cutting the line first would leave the token's first letters at its end.
  it('takes the token out before it cuts the line short', async () => {
    const start = 'The request to GitHub failed: Error: '
    const result = await ask({
      post: async () => {
        throw new Error(`${'x'.repeat(300 - start.length - 5)}${TOKEN} and more`)
      },
    })

    expect('failure' in result && result.failure).toMatch(/x\[toke$/)
    expect(JSON.stringify(result)).not.toContain('ghp_')
  })

  // A parser's message quotes the text it choked on, and a piece of a token is not taken out.
  it('says nothing of a body that is not JSON', async () => {
    const result = await ask({
      post: async () => ({
        ...githubSays(null),
        json: async () => {
          throw new SyntaxError(`Unexpected token 'B', "Bearer ${TOKEN.slice(0, 9)}"... is not valid JSON`)
        },
      }),
    })

    expect(result).toEqual({ failure: "GitHub's answer was not JSON" })
  })
})

describe('isGitHubActivity', () => {
  it('accepts what parseContributions returns', () => {
    expect(isGitHubActivity(parseContributions(answerFor(TWO_WEEKS), READ_AT))).toBe(true)
    expect(isGitHubActivity(TWO_WEEKS)).toBe(true)
  })

  it('rejects the same faults on the finished shape', () => {
    const [first, second] = TWO_WEEKS.weeks
    const withFirstDay = (change: Record<string, unknown>): unknown => ({ ...TWO_WEEKS, weeks: [[{ ...first[0], ...change }, ...first.slice(1)], second] })
    const faults: Readonly<Record<string, unknown>> = {
      nothing: null,
      'a list': [TWO_WEEKS],
      'a level past the scale': withFirstDay({ level: 5 }),
      'a level that is not whole': withFirstDay({ level: 1.5 }),
      'a negative count': withFirstDay({ count: -1 }),
      'a fractional count': withFirstDay({ count: 0.5 }),
      'a count no day could have': withFirstDay({ count: 10001 }),
      'a date in another format': withFirstDay({ date: 'Dec 6, 2026' }),
      'dates out of order': { ...TWO_WEEKS, weeks: [second, first] },
      'a week of 8 days': { ...TWO_WEEKS, weeks: [[...first, second[0]], second.slice(1)] },
      'a week that runs past Saturday': { ...TWO_WEEKS, weeks: [first.slice(0, 6), [first[6], ...second.slice(0, 5)], second.slice(5)] },
      'no weeks': { ...TWO_WEEKS, weeks: [] },
      '55 weeks': { ...TWO_WEEKS, weeks: weeksFrom('2025-12-21', new Array<number>(55 * 7).fill(0)) },
      'a name that is no GitHub login': { ...TWO_WEEKS, login: '<script>' },
      'a total that is not a number': { ...TWO_WEEKS, total: '44' },
      'no word on private work': { ...TWO_WEEKS, includesPrivate: 'yes' },
      'a reading time that is not a date': { ...TWO_WEEKS, fetchedAt: 'yesterday' },
      'a reading time with no time': { ...TWO_WEEKS, fetchedAt: '2026-12-24' },
    }
    for (const [fault, value] of Object.entries(faults)) {
      expect(isGitHubActivity(value), fault).toBe(false)
    }
  })

  it('narrows the value for the code that draws it', () => {
    const value: unknown = TWO_WEEKS
    const total = isGitHubActivity(value) ? value.total : -1
    expect(total).toBe(44)
  })
})

describe('sameLogin', () => {
  it('matches a GitHub login whatever its capitals, as GitHub does', () => {
    expect(sameLogin('soominjo', 'soominjo')).toBe(true)
    expect(sameLogin('SoominJo', 'soominjo')).toBe(true)
  })

  it('tells two accounts apart', () => {
    expect(sameLogin('soominjo', 'soominjo-2')).toBe(false)
    expect(sameLogin('', 'soominjo')).toBe(false)
  })
})

describe('dayNumber', () => {
  it('counts days, so neighbours differ by one across a month or a year', () => {
    expect(dayNumber('1970-01-01')).toBe(0)
    expect(dayNumber('2026-12-01')! - dayNumber('2026-11-30')!).toBe(1)
    expect(dayNumber('2027-01-01')! - dayNumber('2026-12-31')!).toBe(1)
    expect(dayNumber('2028-03-01')! - dayNumber('2028-02-28')!).toBe(2)
  })

  it('refuses text that is not a real day', () => {
    for (const text of ['2026-02-30', '2026-13-01', '2026-1-5', '26-12-24', '2026-12-24T00:00:00Z', '']) {
      expect(dayNumber(text), text).toBeNull()
    }
  })
})
