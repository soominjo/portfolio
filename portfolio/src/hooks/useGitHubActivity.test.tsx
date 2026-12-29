import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GITHUB_ACTIVITY_SNAPSHOT } from '../../../shared/data/githubActivitySnapshot'
import { activityFrom } from '../components/github/activityFixtures'
import { fetchLiveActivity, GITHUB_ACTIVITY_ENDPOINT, useGitHubActivity } from './useGitHubActivity'

const HOUR = 60 * 60 * 1000
/** A reading time this long after the saved copy's (before it, when negative). */
const savedCopyPlus = (ms: number): string => new Date(Date.parse(GITHUB_ACTIVITY_SNAPSHOT.fetchedAt) + ms).toISOString()
const LIVE = activityFrom('2026-12-06', [4, 0, 2, 9, 1, 0, 3], { fetchedAt: savedCopyPlus(HOUR) })
const SAVED = { activity: GITHUB_ACTIVITY_SNAPSHOT, live: false }

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } })

function stubFetch(respond: () => Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>(respond)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** Lets every promise already under way finish. */
const settle = () => act(async () => new Promise<void>((resolve) => setTimeout(resolve, 0)))

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchLiveActivity', () => {
  const signal = new AbortController().signal

  it('asks the site’s own function for JSON', async () => {
    const fetchMock = stubFetch(async () => json({ success: true, data: LIVE }))
    await fetchLiveActivity(signal)

    expect(GITHUB_ACTIVITY_ENDPOINT).toBe('/api/github-activity')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(GITHUB_ACTIVITY_ENDPOINT)
    expect(init?.signal).toBe(signal)
    expect(new Headers(init?.headers).get('Accept')).toBe('application/json')
  })

  it('gives the calendar from a good answer', async () => {
    stubFetch(async () => json({ success: true, data: LIVE }))
    expect(await fetchLiveActivity(signal)).toEqual(LIVE)
  })

  // Review focus: in `vite dev` and on a host without the function, the path
  // answers with index.html and a 200.
  const untrusted: Readonly<Record<string, () => Promise<Response>>> = {
    'an answer that is HTML': async () => new Response('<!doctype html><html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
    'an answer with no content type': async () => new Response(JSON.stringify({ success: true, data: LIVE }), { status: 200, headers: { 'Content-Type': '' } }),
    'an answer that is not ok': async () => json({ success: false, error: 'Could not load GitHub activity' }, 502),
    'a failure sent with a good calendar': async () => json({ success: true, data: LIVE }, 500),
    'an ok answer that says it failed': async () => json({ success: false, data: LIVE }),
    'an answer that fails the shape check': async () => json({ success: true, data: { ...LIVE, weeks: [] } }),
    'an answer with no calendar': async () => json({ success: true }),
    'an answer that names another account': async () => json({ success: true, data: { ...LIVE, login: 'someone-else' } }),
    'an answer older than the saved copy': async () => json({ success: true, data: { ...LIVE, fetchedAt: savedCopyPlus(-HOUR) } }),
    'a body that is not JSON after all': async () => new Response('<html>', { status: 200, headers: { 'Content-Type': 'application/json' } }),
    'JSON that is not an object': async () => json(null),
    'a request that throws': async () => {
      throw new TypeError('Failed to fetch')
    },
  }
  for (const [name, respond] of Object.entries(untrusted)) {
    it(`gives nothing for ${name}`, async () => {
      stubFetch(respond)
      expect(await fetchLiveActivity(signal)).toBeNull()
    })
  }

  it('takes an answer read at the same moment as the saved copy', async () => {
    const sameMoment = { ...LIVE, fetchedAt: GITHUB_ACTIVITY_SNAPSHOT.fetchedAt }
    stubFetch(async () => json({ success: true, data: sameMoment }))
    expect(await fetchLiveActivity(signal)).toEqual(sameMoment)
  })
})

describe('useGitHubActivity', () => {
  it('starts from the saved copy', () => {
    const fetchMock = stubFetch(() => new Promise<Response>(() => {}))
    const { result } = renderHook(() => useGitHubActivity())

    expect(result.current).toEqual(SAVED)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('swaps in the live answer', async () => {
    stubFetch(async () => json({ success: true, data: LIVE }))
    const { result } = renderHook(() => useGitHubActivity())

    await waitFor(() => expect(result.current.live).toBe(true))
    expect(result.current.activity).toEqual(LIVE)
  })

  it('keeps the saved copy when the answer is HTML', async () => {
    const fetchMock = stubFetch(async () => new Response('<!doctype html><html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }))
    const { result } = renderHook(() => useGitHubActivity())

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    await settle()
    expect(result.current).toEqual(SAVED)
  })

  it('keeps the saved copy when the request throws', async () => {
    const fetchMock = stubFetch(async () => {
      throw new TypeError('Failed to fetch')
    })
    const { result } = renderHook(() => useGitHubActivity())

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    await settle()
    expect(result.current).toEqual(SAVED)
  })

  it('stops listening once unmounted', async () => {
    let answer: (response: Response) => void = () => {}
    const fetchMock = stubFetch(
      () =>
        new Promise<Response>((resolve) => {
          answer = resolve
        }),
    )
    const { result, unmount } = renderHook(() => useGitHubActivity())
    const signal = fetchMock.mock.calls[0][1]?.signal
    expect(signal?.aborted).toBe(false)

    unmount()
    expect(signal?.aborted).toBe(true)

    answer(json({ success: true, data: LIVE }))
    await settle()
    expect(result.current).toEqual(SAVED)
  })
})
