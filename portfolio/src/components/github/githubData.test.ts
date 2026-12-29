import { describe, expect, it } from 'vitest'
import { GITHUB_ACTIVITY_SNAPSHOT } from '../../../../shared/data/githubActivitySnapshot'
import { GITHUB_LOGIN, GITHUB_PULL_REQUESTS } from '../../../../shared/data/githubProfile'
import { profile } from '../../../../shared/data/profile'
import { isGitHubActivity, sameLogin } from '../../../../shared/lib/githubCalendar'
import snapshotScript from '../../../scripts/update-github-snapshot.ts?raw'

describe('the saved copy of the GitHub calendar', () => {
  // The copy is published with the site, so the script that writes it asks
  // GitHub only the way the function does, with the token it is given: it
  // never borrows a signed-in `gh` token, which carries scopes. The script
  // needs the network, so this reads its text instead of running it.
  it('is written by a script that asks only through requestCalendar, with GITHUB_TOKEN', () => {
    expect(snapshotScript).toContain('requestCalendar(')
    expect(snapshotScript).toContain('process.env.GITHUB_TOKEN')
    expect(snapshotScript).not.toMatch(/child_process|gh auth|GITHUB_GRAPHQL_URL|Authorization/)
  })

  it('has the shape the page checks for', () => {
    expect(isGitHubActivity(GITHUB_ACTIVITY_SNAPSHOT)).toBe(true)
  })

  it('is for the account the site shows', () => {
    expect(sameLogin(GITHUB_ACTIVITY_SNAPSHOT.login, GITHUB_LOGIN)).toBe(true)
  })

  it('covers a year, as the profile graph does', () => {
    const days = GITHUB_ACTIVITY_SNAPSHOT.weeks.flat().length
    expect(days).toBeGreaterThanOrEqual(364)
    expect(days).toBeLessThanOrEqual(372)
  })

  // Checked against the public calendar. A calendar that counts private work
  // has not been seen yet, so there the days only have to stay within the total.
  it("adds up to GitHub's own total", () => {
    const { total, includesPrivate, weeks } = GITHUB_ACTIVITY_SNAPSHOT
    const counted = weeks.flat().reduce((sum, day) => sum + day.count, 0)
    expect(counted).toBeLessThanOrEqual(total)
    if (!includesPrivate) expect(counted).toBe(total)
  })
})

describe('the GitHub facts kept by hand', () => {
  it('the profile link names the same account', () => {
    expect(profile.githubUrl).toBe(`https://github.com/${GITHUB_LOGIN}`)
  })

  it('counts the Flinki pull requests among the merged ones', () => {
    expect(Number.isInteger(GITHUB_PULL_REQUESTS.merged)).toBe(true)
    expect(GITHUB_PULL_REQUESTS.mergedOnFlinki).toBeGreaterThan(0)
    expect(GITHUB_PULL_REQUESTS.mergedOnFlinki).toBeLessThanOrEqual(GITHUB_PULL_REQUESTS.merged)
  })

  it('dates the pull request count', () => {
    expect(GITHUB_PULL_REQUESTS.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
