import { useEffect, useState } from 'react'
import { GITHUB_ACTIVITY_SNAPSHOT } from '../../../shared/data/githubActivitySnapshot'
import { GITHUB_LOGIN } from '../../../shared/data/githubProfile'
import { isGitHubActivity, sameLogin } from '../../../shared/lib/githubCalendar'
import type { GitHubActivity } from '../../../shared/types/github'

/** The site's own function (api/github-activity.ts). */
export const GITHUB_ACTIVITY_ENDPOINT = '/api/github-activity'

export interface GitHubActivityState {
  readonly activity: GitHubActivity
  /** True once the function's answer has replaced the saved copy. */
  readonly live: boolean
}

const SAVED: GitHubActivityState = { activity: GITHUB_ACTIVITY_SNAPSHOT, live: false }

const isJson = (response: Response): boolean => (response.headers.get('Content-Type') ?? '').toLowerCase().includes('application/json')

/** The calendar in the function's `{ success, data }` body, if it is one this page will draw. */
function trustedCalendar(body: unknown): GitHubActivity | null {
  if (typeof body !== 'object' || body === null) return null
  const { success, data } = body as { success?: unknown; data?: unknown }
  if (success !== true || !isGitHubActivity(data) || !sameLogin(data.login, GITHUB_LOGIN)) return null
  // The edge may serve an answer from before the saved copy was made: the newer of the two is shown.
  return Date.parse(data.fetchedAt) >= Date.parse(GITHUB_ACTIVITY_SNAPSHOT.fetchedAt) ? data : null
}

/**
 * The live calendar, or null for anything short of it: a status that is not
 * ok, a body that is not JSON (in `vite dev`, and on a host without the
 * function, the path answers with index.html), the wrong shape, another
 * account, or no answer at all. Null is not an error here: the block keeps
 * the saved copy and says its date.
 */
export async function fetchLiveActivity(signal: AbortSignal): Promise<GitHubActivity | null> {
  try {
    const response = await fetch(GITHUB_ACTIVITY_ENDPOINT, { signal, headers: { Accept: 'application/json' } })
    if (!response.ok || !isJson(response)) return null
    return trustedCalendar(await response.json())
  } catch {
    // Offline, cancelled on unmount, or a body that would not parse.
    return null
  }
}

/**
 * The owner's GitHub year: the saved copy at once, then the function's answer
 * when it arrives and passes the same check as the saved copy.
 */
export function useGitHubActivity(): GitHubActivityState {
  const [state, setState] = useState<GitHubActivityState>(SAVED)

  useEffect(() => {
    const controller = new AbortController()
    void fetchLiveActivity(controller.signal).then((activity) => {
      if (activity && !controller.signal.aborted) setState({ activity, live: true })
    })
    return () => controller.abort()
  }, [])

  return state
}
