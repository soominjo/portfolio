import { describe, expect, it, vi } from 'vitest'
import {
  CACHE_FRESH,
  CACHE_NONE,
  createGitHubActivityHandler,
  FAILURE_HOLD_MS,
  MEMO_MS,
  type ActivityBody,
  type ActivityDeps,
  type ActivityReply,
  type ActivityRequest,
} from '../../../../shared/lib/githubActivityHandler'
import { CONTRIBUTIONS_QUERY, GITHUB_GRAPHQL_URL } from '../../../../shared/lib/githubCalendar'
import { activityFrom, answerFor, githubSays } from './activityFixtures'

// Stands in for the secret: it starts as a classic token does, and is nothing like one after that.
const TOKEN = 'ghp_stand-in-for-tests'
const START = new Date('2026-12-24T03:00:00.000Z')
const MINUTE = 60 * 1000
const CALENDAR = activityFrom('2026-12-06', [0, 1, 3, 6, 10, 0, 2, 4, 0, 0, 12, 1, 0, 5])
const GET: ActivityRequest = { method: 'GET', headers: {} }

interface Answer {
  readonly status: number
  readonly body: ActivityBody
  readonly headers: Readonly<Record<string, string>>
}

type Post = ActivityDeps['post']

/** A handler on fakes: a clock the test moves, a GitHub that answers as told, and the answers it gave. */
function setup(overrides: Partial<ActivityDeps> = {}) {
  let time = START.getTime()
  const post = vi.fn<Post>(async () => githubSays(answerFor(CALENDAR)))
  const logError = vi.fn<ActivityDeps['logError']>()
  const handle = createGitHubActivityHandler({
    login: 'soominjo',
    token: () => TOKEN,
    post,
    now: () => new Date(time),
    isRateLimited: () => false,
    logError,
    ...overrides,
  })

  async function ask(request: ActivityRequest = GET): Promise<Answer> {
    const headers: Record<string, string> = {}
    const answers: { status: number; body: ActivityBody }[] = []
    const reply: ActivityReply = {
      setHeader: (name, value) => {
        headers[name] = value
      },
      status: (code) => ({
        json: (body) => {
          answers.push({ status: code, body })
        },
      }),
    }
    await handle(request, reply)
    expect(answers, 'one answer per request').toHaveLength(1)
    return { ...answers[0], headers }
  }

  return {
    ask,
    post,
    logError,
    wait: (ms: number) => {
      time += ms
    },
  }
}

describe('the GitHub activity function', () => {
  it('answers GET with the calendar and lets the edge keep it', async () => {
    const { ask, post } = setup()
    const answer = await ask()

    expect(answer.status).toBe(200)
    expect(answer.headers['Cache-Control']).toBe(CACHE_FRESH)
    expect(answer.body).toEqual({ success: true, data: { ...CALENDAR, fetchedAt: START.toISOString() } })

    expect(post).toHaveBeenCalledTimes(1)
    const [url, init] = post.mock.calls[0]
    expect(url).toBe(GITHUB_GRAPHQL_URL)
    expect(init.method).toBe('POST')
    expect(init.headers.Authorization).toBe(`Bearer ${TOKEN}`)
    expect(init.headers['Content-Type']).toBe('application/json')
    // GitHub turns away requests that do not name their client.
    expect(init.headers['User-Agent']).toMatch(/\S/)
    // The account travels as a variable; the query text is the fixed one.
    expect(JSON.parse(init.body)).toEqual({ query: CONTRIBUTIONS_QUERY, variables: { login: 'soominjo' } })
  })

  it('keeps the edge copy for six hours and lets it serve a day longer while it refreshes', () => {
    expect(CACHE_FRESH).toBe('public, s-maxage=21600, stale-while-revalidate=86400')
  })

  it('refuses other methods', async () => {
    const { ask, post } = setup()
    for (const method of ['POST', 'PUT', 'DELETE', undefined]) {
      const answer = await ask({ method, headers: {} })
      expect(answer.status, String(method)).toBe(405)
      expect(answer.headers.Allow).toBe('GET')
      expect(answer.headers['Cache-Control']).toBe(CACHE_NONE)
      expect(answer.body).toEqual({ success: false, error: 'Method not allowed' })
    }
    expect(post).not.toHaveBeenCalled()
  })

  it('refuses a caller over the limit', async () => {
    const isRateLimited = vi.fn<ActivityDeps['isRateLimited']>(() => true)
    const { ask, post } = setup({ isRateLimited })
    const request: ActivityRequest = { method: 'GET', headers: { 'x-forwarded-for': '203.0.113.9' } }
    const answer = await ask(request)

    expect(answer.status).toBe(429)
    expect(answer.headers['Cache-Control']).toBe('no-store')
    expect(answer.body).toEqual({ success: false, error: 'Too many requests. Please try again later.' })
    expect(isRateLimited).toHaveBeenCalledWith(request)
    expect(post).not.toHaveBeenCalled()
  })

  it('says it is not set up when the token is missing', async () => {
    for (const missing of [undefined, '', '   ']) {
      const { ask, post, logError } = setup({ token: () => missing })
      const answer = await ask()
      expect(answer.status).toBe(503)
      expect(answer.headers['Cache-Control']).toBe(CACHE_NONE)
      expect(answer.body).toEqual({ success: false, error: 'GitHub activity is not configured' })
      expect(post).not.toHaveBeenCalled()
      expect(logError).not.toHaveBeenCalled()
    }
  })

  it('reports a GitHub failure without leaking it', async () => {
    const failures: Readonly<Record<string, Post>> = {
      'the request fails': async () => {
        throw new Error(`socket hang up after sending Bearer ${TOKEN}`)
      },
      'the request fails with something that is not an Error': async () => {
        throw `refused: ${TOKEN}`
      },
      'GitHub says the token is bad': async () => githubSays({ message: 'Bad credentials' }, 401),
      'GitHub is down': async () => githubSays('<html>502 Bad Gateway</html>', 502),
      'the body is not JSON': async () => ({
        ok: true,
        status: 200,
        headers: { get: () => null },
        json: async () => {
          throw new SyntaxError('Unexpected token < in JSON')
        },
      }),
      'the answer holds errors instead of a calendar': async () => githubSays({ data: { user: null }, errors: [{ message: `Could not resolve to a User (${TOKEN})` }] }),
      'the answer fails the shape check': async () => githubSays({ data: { user: { login: 'soominjo' } } }),
    }
    for (const [failure, post] of Object.entries(failures)) {
      const { ask, logError } = setup({ post })
      const answer = await ask()

      expect(answer.status, failure).toBe(502)
      expect(answer.headers['Cache-Control'], failure).toBe(CACHE_NONE)
      expect(answer.body, failure).toEqual({ success: false, error: 'Could not load GitHub activity' })
      expect(logError, failure).toHaveBeenCalledTimes(1)
      const logged = logError.mock.calls[0][0]
      expect(typeof logged, failure).toBe('string')
      expect(String(logged), failure).not.toContain(TOKEN)
      expect(JSON.stringify(answer), failure).not.toContain(TOKEN)
    }
  })

  // A token with scopes could read private work, and `read:user` would add
  // private contributions to the calendar that GitHub shows no visitor.
  it('refuses to use a token that carries scopes', async () => {
    const { ask, logError } = setup({ post: async () => githubSays(answerFor(CALENDAR), 200, 'repo, read:user') })
    const answer = await ask()

    expect(answer.status).toBe(502)
    expect(answer.headers['Cache-Control']).toBe(CACHE_NONE)
    expect(answer.body).toEqual({ success: false, error: 'Could not load GitHub activity' })
    expect(logError).toHaveBeenCalledWith('The GitHub token carries scopes (repo, read:user); it must have none')
  })

  // null is an answer with no scopes header at all. A classic token is still
  // used then: the one kind known to get no header is never sent (next test).
  it('uses a classic token that GitHub lists no scopes for', async () => {
    for (const scopes of ['', '  ', null]) {
      const { ask } = setup({ post: async () => githubSays(answerFor(CALENDAR), 200, scopes) })
      expect((await ask()).status, String(scopes)).toBe(200)
    }
  })

  // Only a classic token's scopes can be checked: GitHub lists them on every
  // answer. A fine-grained token gets no such list, so no other kind is sent.
  it('does not send a token that is not a classic one', async () => {
    for (const unfit of ['github_pat_stand-in', 'gho_stand-in', 'stand-in']) {
      const { ask, post, logError } = setup({ token: () => unfit })
      const answer = await ask()

      expect(answer.status, unfit).toBe(502)
      expect(answer.headers['Cache-Control'], unfit).toBe(CACHE_NONE)
      expect(answer.body, unfit).toEqual({ success: false, error: 'Could not load GitHub activity' })
      expect(post, unfit).not.toHaveBeenCalled()
      expect(logError, unfit).toHaveBeenCalledTimes(1)
      const logged = String(logError.mock.calls[0][0])
      expect(logged, unfit).toMatch(/not a classic personal access token/)
      expect(logged, unfit).not.toContain(unfit)
    }
  })

  // GraphQL can send data and errors together, and such a calendar may be partial.
  it('refuses a calendar that comes with errors', async () => {
    const answer = { ...(answerFor(CALENDAR) as Record<string, unknown>), errors: [{ message: 'Something went wrong while executing your query' }] }
    const { ask, logError } = setup({ post: async () => githubSays(answer) })

    expect((await ask()).status).toBe(502)
    expect(logError).toHaveBeenCalledWith('GitHub answered with an error: Something went wrong while executing your query')
  })

  it('refuses a calendar that is for another account', async () => {
    const someoneElse = activityFrom('2026-12-06', [1, 2, 3], { login: 'someone-else' })
    const { ask, logError } = setup({ post: async () => githubSays(answerFor(someoneElse)) })
    const answer = await ask()

    expect(answer.status).toBe(502)
    expect(answer.body).toEqual({ success: false, error: 'Could not load GitHub activity' })
    expect(logError).toHaveBeenCalledWith("GitHub's answer was for another account")
  })

  it('takes the account however GitHub spells its capitals', async () => {
    const capitals = activityFrom('2026-12-06', [1, 2, 3], { login: 'SoominJo' })
    const { ask } = setup({ post: async () => githubSays(answerFor(capitals)) })
    expect((await ask()).status).toBe(200)
  })

  it('says in the log what went wrong', async () => {
    const down = setup({ post: async () => githubSays({ message: 'Bad credentials' }, 401) })
    await down.ask()
    expect(down.logError).toHaveBeenCalledWith('GitHub answered 401')

    const refused = setup({ post: async () => githubSays({ data: { user: null }, errors: [{ message: 'Could not resolve to a User' }] }) })
    await refused.ask()
    expect(refused.logError).toHaveBeenCalledWith('GitHub answered with an error: Could not resolve to a User')

    const empty = setup({ post: async () => githubSays({ data: { user: { login: 'soominjo' } } }) })
    await empty.ask()
    expect(empty.logError).toHaveBeenCalledWith("GitHub's answer held no calendar")
  })

  it('asks GitHub once for requests that arrive together', async () => {
    const { ask, post } = setup()
    const answers = await Promise.all([ask(), ask(), ask()])

    expect(post).toHaveBeenCalledTimes(1)
    for (const answer of answers) {
      expect(answer.status).toBe(200)
      expect(answer.headers['Cache-Control']).toBe(CACHE_FRESH)
      expect(answer.body).toEqual(answers[0].body)
    }
  })

  it('reports one failure once to the requests that waited for it', async () => {
    const post = vi.fn<Post>(async () => githubSays({ message: 'Server Error' }, 500))
    const { ask, logError } = setup({ post })
    const answers = await Promise.all([ask(), ask(), ask()])

    expect(post).toHaveBeenCalledTimes(1)
    expect(logError).toHaveBeenCalledTimes(1)
    expect(answers.map((answer) => answer.status)).toEqual([502, 502, 502])
  })

  it('is not left stuck when the log itself fails', async () => {
    const post = vi.fn<Post>(async () => githubSays({ message: 'Server Error' }, 500))
    const logError = vi.fn<ActivityDeps['logError']>(() => {
      throw new Error('the log is down')
    })
    const { ask, wait } = setup({ post, logError })
    await expect(ask()).rejects.toThrow('the log is down')

    // The failure still holds GitHub off for its minute, then the next request asks afresh.
    wait(30 * 1000)
    expect((await ask()).status).toBe(502)
    expect(post).toHaveBeenCalledTimes(1)

    wait(31 * 1000)
    post.mockImplementation(async () => githubSays(answerFor(CALENDAR)))
    expect((await ask()).status).toBe(200)
    expect(post).toHaveBeenCalledTimes(2)
  })

  it('reuses a good answer for ten minutes', async () => {
    expect(MEMO_MS).toBe(10 * MINUTE)
    const { ask, post, wait } = setup()

    const first = await ask()
    wait(5 * MINUTE)
    const second = await ask()
    expect(post).toHaveBeenCalledTimes(1)
    expect(second.status).toBe(200)
    expect(second.headers['Cache-Control']).toBe(CACHE_FRESH)
    // The reused answer still says when it was read.
    expect(second.body).toEqual(first.body)

    wait(6 * MINUTE)
    const third = await ask()
    expect(post).toHaveBeenCalledTimes(2)
    expect(third.body).toEqual({ success: true, data: { ...CALENDAR, fetchedAt: new Date(START.getTime() + 11 * MINUTE).toISOString() } })
  })

  it('does not ask GitHub again for a minute after a failure', async () => {
    expect(FAILURE_HOLD_MS).toBe(MINUTE)
    const post = vi.fn<Post>(async () => githubSays({ message: 'Server Error' }, 500))
    const { ask, logError, wait } = setup({ post })

    expect((await ask()).status).toBe(502)
    wait(30 * 1000)
    const held = await ask()
    expect(held.status).toBe(502)
    expect(held.body).toEqual({ success: false, error: 'Could not load GitHub activity' })
    expect(post).toHaveBeenCalledTimes(1)
    // One failure, one line in the log.
    expect(logError).toHaveBeenCalledTimes(1)

    wait(31 * 1000)
    post.mockImplementation(async () => githubSays(answerFor(CALENDAR)))
    expect((await ask()).status).toBe(200)
    expect(post).toHaveBeenCalledTimes(2)
  })

  it('goes back to GitHub after a failure once the saved answer is too old', async () => {
    const post = vi.fn<Post>(async () => githubSays(answerFor(CALENDAR)))
    const { ask, wait } = setup({ post })
    expect((await ask()).status).toBe(200)

    wait(11 * MINUTE)
    post.mockImplementation(async () => githubSays({ message: 'Server Error' }, 500))
    expect((await ask()).status).toBe(502)

    wait(2 * MINUTE)
    post.mockImplementation(async () => githubSays(answerFor(CALENDAR)))
    expect((await ask()).status).toBe(200)
    expect(post).toHaveBeenCalledTimes(3)
  })

  it('keeps each handler to its own saved answer', async () => {
    const one = setup()
    const other = setup()
    await one.ask()
    await other.ask()
    expect(one.post).toHaveBeenCalledTimes(1)
    expect(other.post).toHaveBeenCalledTimes(1)
  })
})
