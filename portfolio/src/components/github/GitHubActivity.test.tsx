import { render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GITHUB_ACTIVITY_SNAPSHOT } from '../../../../shared/data/githubActivitySnapshot'
import { GITHUB_PULL_REQUESTS } from '../../../../shared/data/githubProfile'
import { profile } from '../../../../shared/data/profile'
import type { GitHubActivity as Calendar } from '../../../../shared/types/github'
import { intersection, reducedMotion } from '../../test/controls'
import { spokenText } from '../../test/spokenText'
import { activityFrom, SAMPLE_ACTIVITY } from './activityFixtures'
import { formatCount, formatDay } from './activityStats'
import { GitHubActivity, GitHubActivityBlock } from './GitHubActivity'

const PULL_REQUESTS = { merged: 217, mergedOnFlinki: 191, asOf: '2026-12-24' }
const PROFILE_URL = 'https://github.com/soominjo'

interface BlockOptions {
  readonly activity?: Calendar
  readonly live?: boolean
}

function block({ activity = SAMPLE_ACTIVITY, live = false }: BlockOptions = {}) {
  return <GitHubActivityBlock activity={activity} live={live} pullRequests={PULL_REQUESTS} profileUrl={PROFILE_URL} />
}

const total = (): HTMLElement => screen.getByTestId('github-total')
const source = (): HTMLElement => screen.getByTestId('github-source')
const numbers = (): HTMLElement[] => within(screen.getByRole('list', { name: 'GitHub numbers' })).getAllByRole('listitem')
const graph = (): HTMLElement => screen.getByRole('img', { name: /contributions in the last year/ })
/** The numbers on screen right now, the total first: they count up, so they are not always the final ones. */
const onScreen = (): (string | null)[] => screen.getAllByTestId('count-up-output').map((output) => output.textContent)

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('GitHubActivityBlock', () => {
  it("names the year's total and links to the profile", () => {
    render(block())

    expect(screen.getByRole('heading', { level: 3, name: 'GitHub Activity' })).toBeInTheDocument()
    expect(spokenText(total())).toBe('45 contributions in the last year')

    const link = screen.getByRole('link', { name: /github\.com\/soominjo/ })
    expect(link).toHaveAttribute('href', PROFILE_URL)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveAccessibleName('github.com/soominjo (opens in a new tab)')
  })

  it('groups the thousands in a big year', () => {
    render(block({ activity: activityFrom('2026-12-03', [1000, 234]) }))
    expect(spokenText(total())).toBe('1,234 contributions in the last year')
    expect(graph()).toHaveAccessibleName('1,234 contributions in the last year, on 2 days')
  })

  it('draws the calendar as one image that says the total and the days it fell on', () => {
    render(block())
    expect(graph()).toHaveAccessibleName('45 contributions in the last year, on 12 days')
    expect(graph().querySelectorAll('[data-date]')).toHaveLength(22)
  })

  it('shows the three numbers', () => {
    render(block())
    expect(numbers().map(spokenText)).toEqual([
      '217 Pull requests merged 191 on Flinki · as of Dec 24, 2026',
      '12 Active days of the last 22',
      '3 Longest streak days in a row with a contribution',
    ])
  })

  // The pull request count is kept by hand, so it carries its own date: beside
  // a calendar that says it is refreshed every few hours, it would read as live.
  it('dates the pull request count even when the calendar is live', () => {
    render(block({ live: true }))
    expect(source()).not.toHaveTextContent('As of')
    expect(spokenText(numbers()[0])).toBe('217 Pull requests merged 191 on Flinki · as of Dec 24, 2026')
  })

  // Review focus: a year with nothing in it.
  it('shows zeros for a year with nothing in it', () => {
    render(block({ activity: activityFrom('2026-12-03', [0, 0, 0, 0, 0]) }))
    expect(spokenText(total())).toBe('0 contributions in the last year')
    expect(graph()).toHaveAccessibleName('0 contributions in the last year, on 0 days')
    expect(numbers().slice(1).map(spokenText)).toEqual([
      '0 Active days of the last 5',
      '0 Longest streak days in a row with a contribution',
    ])
  })

  describe('says where the numbers come from', () => {
    it('dates the saved copy', () => {
      render(block({ live: false }))
      expect(source()).toHaveTextContent('Public repositories only · As of Dec 24, 2026')
    })

    it('says a live answer is kept fresh', () => {
      render(block({ live: true }))
      expect(source()).toHaveTextContent('Public repositories only · Refreshed from GitHub every few hours')
      expect(source()).not.toHaveTextContent('As of')
    })

    it('says when private work is counted', () => {
      render(block({ live: true, activity: { ...SAMPLE_ACTIVITY, includesPrivate: true } }))
      expect(source()).toHaveTextContent('Includes private work · Refreshed from GitHub every few hours')
      expect(source()).not.toHaveTextContent('Public repositories only')
    })
  })

  it('explains the shades with a key that assistive tech skips', () => {
    render(block())
    const key = screen.getByText('Less').closest('[aria-hidden="true"]')
    expect(key).not.toBeNull()
    expect(within(key as HTMLElement).getByText('More')).toBeInTheDocument()
    expect((key as HTMLElement).querySelectorAll('[data-level]')).toHaveLength(5)
  })

  describe('coming into view', () => {
    it('waits off screen with its numbers at zero and its graph hidden', async () => {
      render(block())
      await new Promise((resolve) => window.setTimeout(resolve, 60))

      expect(onScreen()).toEqual(['0', '0', '0', '0'])
      for (const column of graph().children) expect(column).toHaveClass('opacity-0')
    })

    it('counts its numbers up and fades its graph in once on screen', async () => {
      intersection.isIntersecting = true
      render(block())

      await waitFor(() => expect(graph().children[0]).not.toHaveClass('opacity-0'))
      await waitFor(() => expect(onScreen()).toEqual(['45', '217', '12', '3']), { timeout: 5000 })
    })

    it('shows the final numbers under reduced motion', () => {
      reducedMotion.value = true
      render(block())

      expect(onScreen()).toEqual(['45', '217', '12', '3'])
      for (const column of graph().children) expect(column).not.toHaveClass('opacity-0')
    })
  })
})

describe('GitHubActivity', () => {
  it('draws the saved copy, the profile link and the pull request count kept by hand', () => {
    // No function behind the path here, as in `vite dev`.
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => new Response('<!doctype html>', { status: 200, headers: { 'Content-Type': 'text/html' } })))
    render(<GitHubActivity />)

    expect(spokenText(total())).toBe(`${formatCount(GITHUB_ACTIVITY_SNAPSHOT.total)} contributions in the last year`)
    expect(screen.getByRole('link', { name: /github\.com/ })).toHaveAttribute('href', profile.githubUrl)
    expect(spokenText(numbers()[0])).toContain(`${GITHUB_PULL_REQUESTS.merged} Pull requests merged`)
    expect(spokenText(numbers()[0])).toContain(`as of ${formatDay(GITHUB_PULL_REQUESTS.asOf)}`)
    expect(source()).toHaveTextContent('As of')
  })

  it('swaps in the live calendar when the function answers', async () => {
    const fetchedAt = new Date(Date.parse(GITHUB_ACTIVITY_SNAPSHOT.fetchedAt) + 60 * 60 * 1000).toISOString()
    const live = activityFrom('2026-12-06', [4, 0, 2, 9, 1, 0, 3], { fetchedAt, includesPrivate: true })
    const answer = (): Response =>
      new Response(JSON.stringify({ success: true, data: live }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => answer()))
    render(<GitHubActivity />)

    await waitFor(() => expect(spokenText(total())).toBe('19 contributions in the last year'))
    expect(source()).toHaveTextContent('Includes private work · Refreshed from GitHub every few hours')
  })
})
