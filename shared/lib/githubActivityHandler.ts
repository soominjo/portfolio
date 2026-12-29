import type { GitHubActivity } from '../types/github'
import { requestCalendar, type CalendarPostInit, type CalendarPostResponse, type CalendarResult } from './githubCalendar'

// Everything GET /api/github-activity does, with the outside world handed in
// (token, network, clock, rate limiter, log), so it is tested with fakes and
// api/github-activity.ts only wires it up. Asking GitHub, and which token and
// which answer may be used, is requestCalendar's. Like githubCalendar.ts this
// compiles for the browser's test run and for the function, so it names
// nothing from Node or from @vercel/node.

/**
 * A good answer: Vercel's edge keeps it for six hours and may serve it for a
 * day more while it fetches a new one. The edge takes `s-maxage` and
 * `stale-while-revalidate` off before the browser sees the header, so the
 * browser asks the edge again on every visit.
 */
export const CACHE_FRESH = 'public, s-maxage=21600, stale-while-revalidate=86400'

/**
 * Everything else. Vercel's edge never keeps an error from a function, so a
 * failure is held in FAILURE_HOLD_MS here instead of in a cache header.
 */
export const CACHE_NONE = 'no-store'

/** How long one warm instance reuses a good answer before asking GitHub again. */
export const MEMO_MS = 10 * 60 * 1000

/** How long one warm instance waits after a failure before asking GitHub again. */
export const FAILURE_HOLD_MS = 60 * 1000

const CLIENT_NAME = 'github-activity-graph'

export type ActivityBody = { readonly success: true; readonly data: GitHubActivity } | { readonly success: false; readonly error: string }

/** The part of the incoming request the handler reads. */
export interface ActivityRequest {
  readonly method?: string
  readonly headers: Record<string, string | string[] | undefined>
}

/** The part of the response the handler writes. */
export interface ActivityReply {
  setHeader(name: string, value: string): unknown
  status(code: number): { json(body: ActivityBody): unknown }
}

export interface ActivityDeps {
  /** The one account the calendar is asked for. */
  readonly login: string
  /** The GitHub token, read when a request needs it; undefined or blank when it is not set. */
  token(): string | undefined
  post(url: string, init: CalendarPostInit): Promise<CalendarPostResponse>
  now(): Date
  isRateLimited(request: ActivityRequest): boolean
  /** Receives one line saying why GitHub's answer could not be used, with the token taken out. */
  logError(detail: string): void
}

const FAILED: ActivityBody = { success: false, error: 'Could not load GitHub activity' }

function send(reply: ActivityReply, status: number, cache: string, body: ActivityBody): void {
  reply.setHeader('Cache-Control', cache)
  reply.status(status).json(body)
}

/**
 * The handler for GET /api/github-activity. It answers `{ success, data }`
 * with the calendar, or `{ success, error }` with 405 (not GET), 429 (too many
 * requests), 503 (no token) or 502 (the token or GitHub's answer could not be
 * used). Each handler keeps its own last good answer and its own last failure
 * time, and asks GitHub once however many requests are waiting.
 */
export function createGitHubActivityHandler(deps: ActivityDeps): (request: ActivityRequest, reply: ActivityReply) => Promise<void> {
  let memo: { readonly activity: GitHubActivity; readonly at: number } | null = null
  let failedAt: number | null = null
  let asking: Promise<CalendarResult> | null = null

  /** Asks GitHub and keeps what came back: the calendar, or when it failed, with one line in the log. */
  async function refresh(token: string, at: number): Promise<CalendarResult> {
    const result = await requestCalendar({
      login: deps.login,
      token,
      clientName: CLIENT_NAME,
      readAt: new Date(at).toISOString(),
      post: (url, init) => deps.post(url, init),
    })
    if ('failure' in result) {
      failedAt = at
      deps.logError(result.failure)
    } else {
      memo = { activity: result.activity, at }
      failedAt = null
    }
    return result
  }

  return async (request, reply) => {
    if (request.method !== 'GET') {
      reply.setHeader('Allow', 'GET')
      return send(reply, 405, CACHE_NONE, { success: false, error: 'Method not allowed' })
    }
    if (deps.isRateLimited(request)) {
      return send(reply, 429, CACHE_NONE, { success: false, error: 'Too many requests. Please try again later.' })
    }
    const token = deps.token()?.trim()
    if (!token) return send(reply, 503, CACHE_NONE, { success: false, error: 'GitHub activity is not configured' })

    const at = deps.now().getTime()
    if (memo && at - memo.at < MEMO_MS) return send(reply, 200, CACHE_FRESH, { success: true, data: memo.activity })
    if (failedAt !== null && at - failedAt < FAILURE_HOLD_MS) return send(reply, 502, CACHE_NONE, FAILED)

    // A request that arrives while GitHub is being asked waits for that answer.
    asking ??= refresh(token, at).finally(() => {
      asking = null
    })
    const result = await asking
    if ('failure' in result) return send(reply, 502, CACHE_NONE, FAILED)
    return send(reply, 200, CACHE_FRESH, { success: true, data: result.activity })
  }
}
