import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getClientIp, isRateLimited } from './lib/rateLimit'
import { GITHUB_LOGIN } from '../shared/data/githubProfile'
import { createGitHubActivityHandler } from '../shared/lib/githubActivityHandler'

// GET /api/github-activity: the owner's GitHub contribution calendar, for the
// Experience section. What it does lives in createGitHubActivityHandler
// (shared/lib, tested in portfolio/src/components/github); this file only
// hands it the real token, network, clock, rate limiter and log.

const GITHUB_TIMEOUT_MS = 8000
const REQUESTS_PER_MINUTE = 60
const MINUTE_MS = 60 * 1000

const handle = createGitHubActivityHandler({
  login: GITHUB_LOGIN,
  // A classic token with no scopes, set in Vercel: it reads only what any
  // visitor to the profile can see. Any other token is refused (requestCalendar).
  token: () => process.env.GITHUB_TOKEN,
  post: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS) }),
  now: () => new Date(),
  isRateLimited: (request) => isRateLimited(`github-activity:${getClientIp(request)}`, REQUESTS_PER_MINUTE, MINUTE_MS),
  logError: (detail) => console.error('[/api/github-activity]', detail),
})

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  await handle(req, res)
}
