// The GitHub account the site shows, and the figures a token with no scopes
// cannot ask GitHub for.

/**
 * The owner's GitHub login. The calendar is asked for by this name, and an
 * answer for any other account is refused, on the server and on the page.
 * profile.githubUrl names the same account (githubData.test.ts checks it).
 */
export const GITHUB_LOGIN = 'soominjo'

/**
 * Pull requests merged, counted on `asOf` with the owner's own signed-in `gh`.
 * Most are in the employer's private repositories, which the site's token (no
 * scopes) cannot see, so the page shows this saved figure, with its date,
 * instead of asking GitHub. Recount it when it has moved enough to matter.
 */
export const GITHUB_PULL_REQUESTS = { merged: 217, mergedOnFlinki: 191, asOf: '2026-12-24' } as const
