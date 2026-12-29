# GitHub Activity, BrighterMind and Two Small Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stop `/resume` printing by itself, name each project's database, add BrighterMind as project 15, and show the owner's GitHub year in the Experience section.

**Architecture:** Site copy stays in `shared/data`, so the showcase, the chatbot and the tests read one source. GitHub data comes from a Vercel function whose whole behaviour lives in a factory under `shared/lib` (tested with fakes; `api/github-activity.ts` only wires it to `process.env`, `fetch` and the rate limiter). The page draws a committed snapshot first and swaps in the function's answer when it arrives and passes the same shape check.

**Tech Stack:** React 19, Vite 8, Tailwind 4, framer-motion, Vitest 5 + Testing Library, `@vercel/node` functions, GitHub GraphQL API.

**Spec:** `docs/superpowers/specs/2026-12-24-github-activity-brightermind-design.md`

## Global Constraints

- No commit and no push until the owner says so. Tasks end with a passing check, not a commit; Task 9 lists the commits to make on their word.
- Run Vitest from PowerShell in `C:\portfolio\portfolio` (`npx vitest run <file>`); Bash's lowercase drive path loads Vitest twice.
- Code under `shared/` compiles under two configs: the app's (`verbatimModuleSyntax`, `erasableSyntaxOnly`, no Node types) and the root's (CommonJS, `lib: ES2020`). So: `import type` for types, no enums, no `process`, nothing newer than ES2020 (`Object.hasOwn`, `Array.prototype.at`, `replaceAll` are out).
- Tests that touch `api/` code import only `shared/lib` and `api/lib/rateLimit.ts`: CI's web job has no root `node_modules`, so `@vercel/node` types do not resolve there.
- Tailwind classes are written out in full, never built from a variable.
- GPU runs stay short: render stills for `brightermind` only.
- The token is read from `GITHUB_TOKEN` and never logged. No secret is written to a file.
- Copy, verbatim: type label `Capstone Project`; role `Full-Stack Developer`; tagline `A mental health support platform for students.`; database label `Firestore (Firebase)`; heading `GitHub Activity`; total line `N contributions in the last year`.

## Review Focus

1. `/api/github-activity` answers with HTML (Vite's dev fallback) or broken JSON: the block keeps the snapshot and nothing throws. Pinned in Task 7.
2. GitHub's first week starts mid-week and its last week is short: every square stays on its weekday's row. Pinned in Tasks 4 and 8.
3. A year with no contributions: "0 contributions", zero active days, streak 0, no `NaN`. Pinned in Task 7.
4. `GITHUB_TOKEN` missing in production: 503 with a brief cache, and the page still shows the snapshot. Pinned in Task 5.
5. A 12-letter one-word title (BrighterMind) in the narrowest text columns: it must not break mid-word. Pinned in Task 3.

---

### Task 1: Resume page stops printing by itself

**Files:**
- Modify: `portfolio/src/components/Resume.tsx:1,49-60`
- Test (create): `portfolio/src/components/Resume.test.tsx`

- [ ] **Step 1: Write the failing tests.** `Resume` rendered with fake timers and `window.print = vi.fn()`:
  - `does not open the print dialog by itself`: advance 2000 ms, `expect(window.print).not.toHaveBeenCalled()`.
  - `prints when the visitor presses the button`: click the button named `Print / Save as PDF`, `expect(window.print).toHaveBeenCalledTimes(1)`.
- [ ] **Step 2:** `npx vitest run src/components/Resume.test.tsx`: the first test fails (print called once).
- [ ] **Step 3:** Delete the `useEffect` that calls `window.print()` and the `useEffect` import; the doc comment says printing happens only from the toolbar button (the owner's call, 2026-12-24).
- [ ] **Step 4:** Re-run: both pass.

### Task 2: Databases named in project stacks

**Files:**
- Modify: `shared/data/projects.ts` (Maneho.ai, Flux, JungFPS stacks), `portfolio/src/lib/techIcons.ts` (`MARKS`)
- Test: `portfolio/src/lib/techIcons.test.ts`, `portfolio/src/components/projects/projectData.test.ts`

- [ ] **Step 1: Failing tests.**
  - `techIcons.test.ts`, in "covers the names the project data uses": add `'Firestore (Firebase)': 'Firebase'`.
  - `projectData.test.ts`: `names each project's database in its stack` with
    `{ flinki: 'PostgreSQL', 'commission-monitoring-system': 'SQLite', 'unwnd-cafe': 'Sanity', 'maneho-ai': 'Firestore (Firebase)', 'flux-fitness-tracker': 'Firestore (Firebase)', jungfps: 'PostgreSQL' }`; each project's `techStack` contains its name. (Task 3 adds `brightermind: 'SQLite'`.)
- [ ] **Step 2:** Run both files: the new assertions fail.
- [ ] **Step 3:** Maneho.ai and Flux: `'Firebase'` becomes `'Firestore (Firebase)'`. JungFPS: `'PostgreSQL'` goes right after `'Supabase'`. `MARKS` gains `['Firestore (Firebase)', siFirebase]`.
- [ ] **Step 4:** Re-run: pass.

### Task 3: BrighterMind, project 15

**Files:**
- Create: `portfolio/public/projects/brightermind.webp` (1440x900), `brightermind-mobile.webp` (351x752, 54px status band), `devices/brightermind.webp`, `devices/brightermind-mirrored.webp`
- Modify: `shared/types/project.ts` (`ProjectType`), `shared/data/projects.ts`, `shared/data/showcase.ts`, `portfolio/src/components/projects/panelText.ts` (`TYPE_LABELS`), `portfolio/src/components/projects/backdrops/projectBackdrops.ts`, `portfolio/src/lib/techIcons.ts`, `api/chat.ts` (`PROJECT_TYPE_LABELS`, `PROJECT_GROUPS`), `portfolio/scripts/render-device-stills.ts` (optional ids)
- Test: `projectData.test.ts`, `panelText.test.ts`, `portfolio/src/components/sections/Projects.test.tsx`, `techIcons.test.ts`

**Interfaces:**
- Produces: `ProjectType` includes `'capstone'`; project id `'brightermind'`.

- [ ] **Step 1: Screens.** Run the rebuild's web app from `C:\mental\Brightermind\apps\web` on port 3111 (sample data, no sign-in) and capture its home page in the dark theme with a copy of `.superpowers/project-screens/capture.mjs`: desktop 1440x900 at 1x, phone with the 54px band. Stop the server afterwards. Look at both images before using them.
- [ ] **Step 2: Failing tests.**
  - `projectData.test.ts`: `SHOWCASE_IDS` ends with `'brightermind'` (comment: 01 to 15); `PROJECT_TYPES.brightermind = 'capstone'`; `DEVICE_PAIRS.brightermind = 'laptop+phone'`; `PHONE_SHOTS.brightermind = '/projects/brightermind-mobile.webp'`; the database map gains `brightermind: 'SQLite'`; new test `gives the capstone no link`.
  - `panelText.test.ts`: `metaLine({ type: 'capstone', role: 'Full-Stack Developer' })` is `'Capstone Project · Full-Stack Developer'`; `keeps a 12-letter one-word title inside every column` (see Step 5).
  - `Projects.test.tsx`: 15 headings.
  - `techIcons.test.ts`: `'Django REST Framework': 'Django'`, `'React Native': 'React'`, `Expo: 'Expo'`.
- [ ] **Step 3:** Run them: fail.
- [ ] **Step 4: Data.** Add `'capstone'` to `ProjectType` (doc comment: a university capstone project). Add the entry from the spec, Part 3, to `featuredProjects` (`order: 10`, no `liveUrl`), append its id to `SHOWCASE_ORDER`, add `capstone: 'Capstone Project'` to `TYPE_LABELS`, the three marks to `MARKS`, a `brightermind` backdrop on scene `'stars'` in colours sampled from the new desktop screenshot, and in `api/chat.ts` the label `capstone: 'University capstone project'` plus a group `{ heading: 'CAPSTONE PROJECT', types: ['capstone'] }` after the personal projects.
- [ ] **Step 5: Title width.** Measure "BrighterMind" against "CADpractice" in Syne bold in a browser. If it is wider than 6.9 times its font size, lower `LARGE_TITLE_MAX` to 11 so 12-letter titles take the medium scale, and pin that in `panelText.test.ts`; if not, pin that it fits with the measured ratio.
- [ ] **Step 6: Stills.** `render-device-stills.ts` takes optional project ids (`npm run stills -- brightermind`) and renders only their two stills; an id with no still is an error. Run it for `brightermind`.
- [ ] **Step 7:** `npx vitest run src/components/projects src/components/sections src/lib`: pass. `npm run typecheck` in the root (the chatbot's exhaustive record) and in `portfolio`: pass.

### Task 4: GitHub calendar types, parser and shape check

**Files:**
- Create: `shared/types/github.ts`, `shared/lib/githubCalendar.ts`
- Test (create): `portfolio/src/components/github/githubCalendar.test.ts`

**Interfaces:**
- Produces:
  - `type ContributionLevel = 0 | 1 | 2 | 3 | 4`
  - `interface ContributionDay { readonly date: string; readonly count: number; readonly level: ContributionLevel }` (`date` is `YYYY-MM-DD`)
  - `interface GitHubActivity { readonly login: string; readonly total: number; readonly includesPrivate: boolean; readonly weeks: readonly (readonly ContributionDay[])[]; readonly fetchedAt: string }`
  - `const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql'`, `const CONTRIBUTIONS_QUERY: string` (variable `$login`; selects `login`, `contributionsCollection { restrictedContributionsCount contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } } }`)
  - `parseContributions(payload: unknown, fetchedAt: string): GitHubActivity | null`
  - `isGitHubActivity(value: unknown): value is GitHubActivity`

- [ ] **Step 1: Failing tests.**
  - `reads GitHub's answer into weeks of days`: a two-week payload gives `total`, `login`, levels `NONE..FOURTH_QUARTILE` as 0..4, and `includesPrivate` true only when `restrictedContributionsCount > 0`.
  - `keeps a first week that starts mid-week short` (3 days stays 3 days).
  - `rejects what it cannot trust`: each of these gives `null`: `null`, `{ errors: [...] }` with no data, `user: null`, a level name it does not know, a negative or fractional count, a date that is not `YYYY-MM-DD`, dates out of order, a week of 8 days, 55 weeks, no weeks.
  - `isGitHubActivity` accepts what `parseContributions` returns and rejects the same list of faults on the normalised shape, plus a `fetchedAt` that is not a date.
- [ ] **Step 2:** Run: fails (no module).
- [ ] **Step 3:** Implement both files. Bounds: 1 to 54 weeks, 1 to 7 days a week, counts are integers from 0 to 10000, dates strictly increasing.
- [ ] **Step 4:** Run: pass.

### Task 5: The function

**Files:**
- Create: `shared/lib/githubActivityHandler.ts`, `shared/data/githubProfile.ts`, `api/github-activity.ts`
- Test (create): `portfolio/src/components/github/githubActivityHandler.test.ts`

**Interfaces:**
- Consumes: Task 4's `CONTRIBUTIONS_QUERY`, `GITHUB_GRAPHQL_URL`, `parseContributions`.
- Produces:
  - `GITHUB_LOGIN = 'soominjo'`, `GITHUB_PULL_REQUESTS = { merged: 217, mergedOnFlinki: 191, asOf: '2026-12-24' } as const`
  - `type ActivityBody = { readonly success: true; readonly data: GitHubActivity } | { readonly success: false; readonly error: string }`
  - `interface ActivityRequest { readonly method?: string; readonly headers: Record<string, string | string[] | undefined> }`
  - `interface ActivityReply { setHeader(name: string, value: string): unknown; status(code: number): { json(body: ActivityBody): unknown } }`
  - `interface ActivityDeps { login; token(): string | undefined; post(url, init): Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>; now(): Date; isRateLimited(request): boolean; logError(detail: unknown): void }`
  - `createGitHubActivityHandler(deps: ActivityDeps): (request: ActivityRequest, reply: ActivityReply) => Promise<void>`
  - `CACHE_FRESH = 'public, s-maxage=21600, stale-while-revalidate=86400'`, `CACHE_BRIEF = 'public, s-maxage=60'`, `MEMO_MS = 600000`

- [ ] **Step 1: Failing tests** (fake `post`, fake clock, a recording reply):
  - `answers GET with the calendar and lets the edge keep it`: 200, `CACHE_FRESH`, `{ success: true, data }`; the request went to `GITHUB_GRAPHQL_URL` with `Authorization: Bearer <token>` and the login as a variable.
  - `refuses other methods`: POST gives 405 with `Allow: GET`.
  - `refuses a caller over the limit`: 429, `Cache-Control: no-store`, GitHub not called.
  - `says it is not set up when the token is missing`: 503, `CACHE_BRIEF`, GitHub not called. (Review Focus 4.)
  - `reports a GitHub failure without leaking it`: for a rejected `post`, a non-ok status and an unparseable body: 502, `CACHE_BRIEF`, body `{ success: false, error: 'Could not load GitHub activity' }`, `logError` called once, and neither the body nor the logged detail contains the token.
  - `reuses a good answer for ten minutes`: two GETs 5 minutes apart call GitHub once; a third after 11 minutes calls it again.
- [ ] **Step 2:** Run: fails.
- [ ] **Step 3:** Implement the factory and the data file. `api/github-activity.ts` is wiring only: `token: () => process.env.GITHUB_TOKEN`, `post` is `fetch` with `AbortSignal.timeout(8000)`, the limiter key is `github-activity:<ip>` at 60 a minute, `logError` is `console.error('[/api/github-activity]', detail)`.
- [ ] **Step 4:** Run: pass. `npm run typecheck` in the root: pass.

### Task 6: The saved copy

**Files:**
- Create: `portfolio/scripts/update-github-snapshot.ts`, `shared/data/githubActivitySnapshot.ts` (generated)
- Modify: `portfolio/package.json` (script `github:snapshot`)
- Test (create): `portfolio/src/components/github/githubData.test.ts`

**Interfaces:**
- Produces: `GITHUB_ACTIVITY_SNAPSHOT: GitHubActivity`.

- [ ] **Step 1: Failing test.** `the saved copy has the shape the page checks for` (`isGitHubActivity(GITHUB_ACTIVITY_SNAPSHOT)`, `login === GITHUB_LOGIN`, its day counts add up to `total` unless `includesPrivate`); `the profile link names the same account` (`profile.githubUrl` ends with `/${GITHUB_LOGIN}`).
- [ ] **Step 2:** The script: token from `GITHUB_TOKEN` (changed after review: a classic token with no scopes, as the function uses, asked through the shared `requestCalendar()`; no `gh auth token` fallback, since that token carries scopes); posts `CONTRIBUTIONS_QUERY`; `parseContributions`; writes the file with one week per line under a "generated, do not edit" header; prints the total and the day count; exits 1 with a plain message when there is no token or the answer fails the check. It never prints the token.
- [ ] **Step 3:** `npm run github:snapshot`, then run the test: pass.

### Task 7: Numbers from the calendar, and the hook

**Files:**
- Create: `portfolio/src/components/github/activityStats.ts`, `portfolio/src/hooks/useGitHubActivity.ts`
- Test (create): `portfolio/src/components/github/activityStats.test.ts`, `portfolio/src/hooks/useGitHubActivity.test.tsx`
- Modify: `portfolio/vitest.config.ts` (coverage includes `src/components/github/**` and `src/hooks/useGitHubActivity.ts`)

**Interfaces:**
- Produces:
  - `activityStats(activity): { readonly days: number; readonly activeDays: number; readonly longestStreak: number }`
  - `monthLabels(weeks): { readonly week: number; readonly name: string }[]` (the first week of each month by its first day; a first label less than 3 weeks before the next is dropped)
  - `firstWeekOffset(weeks): number` (0 for Sunday)
  - `formatDay(date: string): string` (`'Dec 24, 2026'`, read as UTC), `dayTip(day): string`, `formatCount(value: number): string` (`'1,234'`)
  - `useGitHubActivity(): { readonly activity: GitHubActivity; readonly live: boolean }`, `GITHUB_ACTIVITY_ENDPOINT = '/api/github-activity'`

- [ ] **Step 1: Failing tests.**
  - Stats: a hand-made three-week calendar gives the expected days, active days and streak; a streak that runs across a week boundary counts as one; `a year with nothing in it gives zeros` (Review Focus 3).
  - Labels: months fall on the right week; a crowded first label is dropped.
  - `dayTip`: `'No contributions · Dec 24, 2026'`, `'1 contribution · …'`, `'5 contributions · …'`.
  - Hook: `starts from the saved copy`; `swaps in the live answer`; `keeps the saved copy when the answer is HTML`, `… is not ok`, `… fails the shape check`, `… names another account`, `… when the request throws` (Review Focus 1); `stops listening once unmounted`.
- [ ] **Step 2:** Run: fails.
- [ ] **Step 3:** Implement. The hook fetches once on mount with an `AbortController`, requires `response.ok`, a JSON content type, `success === true`, `isGitHubActivity(data)` and `data.login === GITHUB_LOGIN`.
- [ ] **Step 4:** Run: pass.

### Task 8: The block

**Files:**
- Create: `portfolio/src/components/github/CountUp.tsx`, `ContributionGraph.tsx`, `GitHubActivity.tsx`
- Modify: `portfolio/src/components/sections/About.tsx` (between the timeline and `<TechStack />`)
- Test (create): `portfolio/src/components/github/GitHubActivity.test.tsx`; modify `portfolio/src/components/sections/About.test.tsx`

**Interfaces:**
- Consumes: Tasks 5 to 7.
- Produces: `GitHubActivity()` (uses the hook) and `GitHubActivityBlock({ activity, live, pullRequests, profileUrl })` for tests.

- [ ] **Step 1: Failing tests.**
  - `names the year's total and links to the profile`: heading `GitHub Activity` at level 3, `287 contributions in the last year` for a fixture, a link to `https://github.com/soominjo` that opens in a new tab with `rel="noopener noreferrer"`.
  - `draws one square per day on its weekday's row`: a fixture whose first week has 3 days renders 4 placeholders before them and every day once (Review Focus 2); the graph is one image named `287 contributions in the last year, on 59 days`.
  - `shows the three numbers`: pull requests merged with `191 on Flinki · as of Dec 24, 2026` (the date added after review: the count is kept by hand), active days with `of the last N`, longest streak.
  - `says where the numbers come from`: saved copy gives `As of Dec 24, 2026`; live gives `Refreshed from GitHub every few hours`; `includesPrivate` adds `Includes private work`.
  - `names a day on hover` and hides the tip on leave.
  - `shows the final numbers under reduced motion`.
  - `About.test.tsx`: `puts GitHub activity between the timeline and the tech stack, inside #experience`.
- [ ] **Step 2:** Run: fails.
- [ ] **Step 3:** Implement to the options page's Activity 1 in the site's cyan: 53 columns that share the width, squares with 22% corners, month names above, Mon/Wed/Fri at the side from `lg` up, the side numbers in a column from `lg` up and three across below it, columns fading in left to right once in view, numbers counting up once in view.
- [ ] **Step 4:** Run: pass.

### Task 9: Checks, review, hand-over

- [ ] `npm run lint`, `npm run typecheck`, `npm run coverage`, `npm run build` in `portfolio`; `npm run typecheck` in the root. All pass, coverage stays over 80%.
- [ ] Headless Edge screenshots of the Experience block and project 15 in dark, light and at 390px wide; `/resume` loaded with a print spy.
- [ ] A fresh reviewer reads the whole diff; a security reviewer reads the function.
- [ ] Tell the owner what to look at and the two things only they can do (the GitHub switch, the token).
- [ ] On the owner's word, commit as: `docs:` (spec and plan), `fix:` (resume page), `feat:` (database names), `feat:` (BrighterMind), `feat:` (GitHub activity).
