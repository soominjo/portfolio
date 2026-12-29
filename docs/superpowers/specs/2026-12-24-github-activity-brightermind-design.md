# GitHub activity, BrighterMind and two small fixes: design

Date: 2026-12-24. Branch: `feat/github-activity-brightermind`, from `origin/main` (a94ee59).

## Why

The owner is job hunting as an AI engineer and wants a hiring manager to see, at a glance and in a way that can be checked, how much they ship. Four changes serve that: a GitHub activity block, the capstone project, database names in each project's stack, and a resume page that does not open the print dialog by itself.

## What the owner decided (2026-12-24)

Picked from the options page `.superpowers/brainstorm/stats-github-options/index.html`:

| Part | Decision |
|---|---|
| Header numbers | Skipped for now |
| GitHub activity | Option 1: the full-year graph with three numbers beside it, as its own block in the Experience section |
| BrighterMind | Add it as project 15, last in the showcase |
| Two small fixes | Both: no auto-print on `/resume`, and databases named in project stacks |
| Career-journey graph | Skipped for now |

The owner then said to start building, so the choices below that they did not rule on are marked **my call**.

## Goals

- A visitor sees the owner's GitHub year the way GitHub draws it, with the numbers a hiring manager looks for, and can click through to the profile and see the same total there.
- BrighterMind reads as what it is: a capstone that a campus adopted, now being rebuilt by its team.
- Every project that has a database names it.
- `/resume` opens and stays as it is until the visitor presses a button.

## Not in this work

- Header numbers and the career-journey graph (skipped by the owner).
- A database name for the Leads Management System. Its code is not on this machine or in the owner's GitHub account, so the name stays out until the owner confirms it.
- Changing the resume PDF's wording: the Tech Stack block and the resume page keep "Firebase", as the PDF says it.

## Must never happen

- The site showing a number GitHub does not show a visitor. A hiring manager who clicks through must find the same total.
- A GitHub token that can read anything private. The token has no scopes.
- A screenshot that shows a real person's mental-health data. BrighterMind's screens come from the rebuild, which runs on sample data.
- The word "Confidential" coming back to the client projects.

## Constraints

- Nothing is committed or pushed until the owner says so.
- Short GPU runs only: this laptop has crashed under long ones. Device stills are rendered for the new project only.
- The suite's pins move with the data: 14 projects become 15.
- Tailwind reads class names as text, so every class is written out in full, never glued to a variable.

## Part 1: resume page

`Resume.tsx` loses the effect that calls `window.print()` 400 ms after the page renders. The toolbar keeps its three buttons; "Print / Save as PDF" is now the only thing that opens the dialog.

## Part 2: databases in project stacks

| Project | Before | After |
|---|---|---|
| Maneho.ai | Firebase | Firestore (Firebase) |
| Flux | Firebase | Firestore (Firebase) |
| JungFPS | Supabase | Supabase, PostgreSQL |
| BrighterMind | new | SQLite |
| Flinki, Commission, unwnd.cafe | PostgreSQL + Prisma, SQLite, Sanity | no change |
| Carmel Coffee POS, Dental Ioúlios | none | no change: prototypes with no database |
| Leads Management System | none | no change until the owner confirms the database |

"Firestore (Firebase)" keeps the Firebase logo on its tile.

## Part 3: BrighterMind, project 15

One entry that tells both chapters (**my call**, the pick shown on the options page):

- **Label:** "Capstone Project · Full-Stack Developer". `capstone` is a new project type. The role is the one the owner's own BrighterMind 2.0 proposal gives them.
- **Tagline:** "A mental health support platform for students."
- **Text:** "A platform that helps students recognize, understand and cope with anxiety: GAD-7 screening, daily mood tracking, guided coping activities, sessions with psychologists and a peer community. Built as our capstone at Cavite State University, Bacoor City Campus, where the guidance office adopted it after an evaluation by 140 students, faculty and IT professionals. Our team of three is now rebuilding it as a web and mobile app; the screens show that rebuild." The campus facts and the team size come from the same proposal (**my call** to state them; the owner can strike them).
- **Stack:** Python, Django, SQLite (the capstone), then Next.js, TypeScript, Tailwind CSS, Django REST Framework, React Native, Expo (the rebuild).
- **Devices:** laptop and phone (its neighbour, Dental Ioúlios, is on a PC and phone), showing the rebuild's home page in its dark theme at desktop and phone width.
- **Link:** none. The link saved on the owner's `brightermind` repo answers "Not Found".
- **Backdrop:** the night-sky scene in BrighterMind's green, sage and peach (**my call**: late additions reuse a scene in their own colours, as the three client projects did; the row before it uses a different scene).
- **Chatbot:** learns the project from the shared data, under its own "CAPSTONE PROJECT" heading.

## Part 4: GitHub activity

### Where the data comes from

| Approach | For | Against |
|---|---|---|
| **A. A server function asks GitHub; the page falls back to a saved copy** (picked) | Fresh without a rebuild; the token stays on the server; the block still draws when GitHub or the token is missing | One function and one environment variable |
| B. The browser reads GitHub's public graph page | No token | Unofficial HTML that changes without notice; blocked across origins |
| C. A copy saved at build time only | Nothing to run | Goes stale between deploys, which defeats "how active I am" |

- `GET /api/github-activity` asks GitHub's GraphQL API for the owner's contribution calendar, checks the answer's shape, and replies `{ success, data }`.
- Vercel's edge keeps a good answer for 6 hours and may serve it for a further day while it fetches a new one. Failures are kept only briefly.
- The token is `GITHUB_TOKEN` in Vercel: a classic token with **no scopes**, enough to read what any visitor can.
  - This is checked, not assumed. GitHub lists a classic token's scopes on every answer, so a token that lists any is refused. A fine-grained token's permissions are listed nowhere, so any token that is not a classic one (`ghp_…`) is refused without being sent.
  - An answer is used only when it lists no GraphQL errors, passes the shape check and is for the owner's account.
- The page starts from `shared/data/githubActivitySnapshot.ts`, a real copy made by `npm run github:snapshot`, and swaps in the live answer when it arrives and passes the same shape check.
  - The script asks GitHub through the same code as the function (`requestCalendar()` in `shared/lib/githubCalendar.ts`), so it takes the same kind of token, from `GITHUB_TOKEN`, and refuses the same answers. A signed-in `gh` token is not used: it carries scopes, and the saved copy is published with the site.

### What it shows

- Heading "GitHub Activity", a link to the profile, and "N contributions in the last year".
- The graph: one column per week, Sunday at the top, five shades in the site's cyan (**my call**: the options page's default colour; GitHub green was the alternative). Hovering a day names its count and date.
- A footnote that says whether private work is counted, and whether the numbers are live or "as of" the saved copy's date.
- Three numbers: pull requests merged (217, of which 191 on Flinki, counted on 2026-12-24 and kept in `shared/data/githubProfile.ts`, because a token with no scopes cannot count pull requests in private repositories), active days, and the longest streak. The last two are worked out from the calendar. The pull request count is not live, so its note carries the day it was counted ("191 on Flinki · as of Dec 24, 2026").

### What the owner needs to do

1. On their GitHub profile, open **Contribution settings** above the graph and tick **Private contributions**. Until then GitHub shows visitors 287 contributions, and so does the site. With it on, both show the full figure, private work included.
2. Create a classic personal access token with no scopes and add it to the Vercel project as `GITHUB_TOKEN`.

After both steps, `npm run github:snapshot` with that token in `GITHUB_TOKEN` refreshes the saved copy, and the function's answer should be compared with the profile page once to confirm they agree.

## Left to the builder

File layout, component split, exact Tailwind classes, and test names: see the plan, `docs/superpowers/plans/2026-12-24-github-activity-brightermind.md`.
