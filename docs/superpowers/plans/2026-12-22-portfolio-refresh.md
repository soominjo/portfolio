# Portfolio Refresh Implementation Plan

> **For agentic workers:** this plan is run by parallel subagents, one per task, each owning the files its
> task lists. The owner asked for a lean build: **no test-first steps, no new tests, no commits**. A task
> is done when its own files compile; the integrator runs typecheck, build and screenshots at the end, and
> the full suite is a later QA pass.

**Goal:** make the site, chatbot and resume page follow the AI Engineer resume, show 14 projects in the new
order (three confidential), and turn Featured Projects into one always-moving list with no dead bands.

**Architecture:** content lives in `shared/data/*` and is read by the site, `api/chat.ts` and
`Resume.tsx`, so rewriting the data updates all three. The showcase keeps its single live 3D stage over
the active row; rows get the 3D composition's own shape, the devices get an idle float, and the other
rows' stills float in CSS. The phone swipe deck is deleted and the list serves every width.

**Tech Stack:** React 19, TypeScript 6, Vite 8, Tailwind v4, framer-motion, three.js, Vercel functions (Groq).

**Spec:** `docs/superpowers/specs/2026-12-22-portfolio-refresh-design.md`

## Global Constraints

- Branch `feat/portfolio-refresh` in `C:\portfolio`. Do not commit, push, stash, switch branches, or touch `stash@{0}`.
- The owner's dev server (port 5173) and other sessions share this tree: edit with exact replacements, never run `prettier --write`, never kill a process you did not start.
- Edit only the files your task owns. If you need a change in another task's file, report it instead.
- No new tests. Fix or delete a test only when it stops `tsc -b` compiling or tests code you deleted. Do not run the whole suite.
- Tailwind reads source as text: write every class name whole, never glued to a variable; no class-like text in comments.
- No `console.log`. Named interfaces for props. No mutation of shared data.
- Copy marked **verbatim** below is the owner's resume wording: reproduce it exactly.
- Typecheck from PowerShell: `npm run typecheck` in `C:\portfolio\portfolio`; the API with `npx tsc -p tsconfig.json --noEmit` in `C:\portfolio`.

## Review Focus

1. A confidential project must never render a link or "Visit site", in the row, the details dialog or the chatbot's answers.
2. With `prefers-reduced-motion`, nothing floats: not the 3D devices, not the stills.
3. At 320px wide the list must not scroll sideways, and the two buttons stay on one row or wrap cleanly.
4. A project with no backdrop entry must not show its still through the live stage (double image).
5. The chatbot must not state an unconfirmed journey date.

(No tests are added for these in this pass, by the owner's choice; the integrator checks 1–4 by eye in
screenshots and 5 by reading the generated prompt. They are the first things for the QA pass to pin.)

---

### Task 0: Assets and mockups (already running)

- `assets-shots`: `portfolio/public/projects/{jungfps,carmel-coffee-pos,dental-ioulios}{,-tablet,-mobile}.webp` and `portfolio/src/assets/portrait-desk.webp` (1100x1375), `portrait-desk-640.webp` (640x800).
- `mockups`: `.superpowers/brainstorm/headline-stats-options/index.html`.

### Task 1: Content (data, chatbot, resume page, bio, form, photo)

**Files:**
- Modify: `shared/types/project.ts`, `shared/data/profile.ts`, `shared/data/skills.ts`, `shared/data/experience.ts`, `shared/data/projects.ts` (existing entries only), `shared/data/showcase.ts`, `api/chat.ts`, `portfolio/src/components/Resume.tsx`, `portfolio/src/components/sections/About.tsx`, `portfolio/src/components/sections/Contact.tsx`, `portfolio/src/components/contact/TerminalForm.tsx`, `portfolio/src/components/contact/HoloPortrait.tsx`, `portfolio/src/components/skills/*` (only if seven groups need it)
- Create: `shared/data/journey.ts`, `shared/data/resume.ts`, `portfolio/public/Genessis_Contreras_AI_Engineer_Resume.pdf` (copy of the Downloads file)
- Delete: `portfolio/src/assets/portrait.webp`, `portrait-640.webp` (once HoloPortrait uses the new files)
- Tests: only those beside the files above, only to compile.

**Interfaces — Produces:**
- `ProjectType = 'internal' | 'external' | 'personal' | 'client'`; `Project.confidential?: boolean` ("True for client work under confidentiality: no link, no client detail.").
- `SHOWCASE_ORDER` = `commission-monitoring-system, flinki, switchboard, cadpractice, tms, mythica, reviva, leads-management-system, unwnd-cafe, maneho-ai, flux-fitness-tracker, jungfps, carmel-coffee-pos, dental-ioulios`. Remove `NEXT_LABELS` (Task 2 removes its only reader, `nextLabel`).
- `profile` gains `tagline`, `summary`, `portfolioUrl`, `training: string[]`, `earlierEducation: EducationEntry[]`.
- `journey: JourneyStage[]` with `{ id, title, org, kind: 'internship' | 'role' | 'training', period, periodConfirmed, note }`.
- `resumeKeyProjects: { id, title, context, description, stack: string[] }[]` and `RESUME_PDF_PATH = '/Genessis_Contreras_AI_Engineer_Resume.pdf'`.

- [ ] **Step 1: types.** Add `'client'` and `confidential` as above; update the type's doc comment.

- [ ] **Step 2: `profile.ts`.** `title: 'AI Engineer'`, `tagline: 'Generative AI, LLM Apps & Full Stack'`, `location: 'Bacoor City, Cavite'`, `phone: '+63 991 397 4400'`, `portfolioUrl: 'https://genessis-contreras.vercel.app'`, email, LinkedIn and GitHub unchanged. `education`: the BSIT entry only; `earlierEducation`: the Theresian entry. `training: ['Software Engineering Bootcamp', 'AI Enablement Bootcamp', 'Odoo Seminar']`. `summary` **verbatim**:
  > AI engineer who builds generative AI into real products, with almost 2 years of full-stack experience in TypeScript, React, Node.js and Python. At Hytel I lead the Flinki web app and tune its LLM features on Gemini and Claude: prompts, context, tool calling, grounding and the checks around them. I also built a RAG pipeline on Vertex AI.

- [ ] **Step 3: `skills.ts`.** Seven groups, **verbatim**, in this order (keep an `icon` per group in the existing glyph style):
  - AI & LLM: Generative AI, LLM integration, Gemini, Claude (Anthropic API), Vertex AI, Genkit, prompt engineering, tool/function calling, structured outputs (Zod), RAG, embeddings, vector search, Cloud Vision OCR
  - AI Quality & Safety: grounding, guardrails, prompt regression tests, output validation and retries, HTML/CSS sanitization, sandboxed rendering, quotas and kill switches
  - Languages: TypeScript, JavaScript, Python, SQL, PHP, Dart, HTML, CSS
  - Frontend: React, Next.js, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Zustand, Flutter
  - Backend & Data: Node.js, Fastify, Express, tRPC, Django, Laravel, REST APIs, Prisma, PostgreSQL, MySQL, SQLite, Supabase, Firebase, pandas, Stripe
  - Cloud & DevOps: Google Cloud (GCP), Docker, Vercel, GitHub Actions CI/CD, Sentry, Git
  - Testing & Process: Vitest, React Testing Library, Playwright, manual QA, Agile/Scrum, Claude Code, Codex

  Then open the Tech Stack block (`components/skills/`) and make seven groups and the new names lay out and resolve icons sensibly (names without a logo fall back the way unknown names already do).

- [ ] **Step 4: `experience.ts`.** Bullets **verbatim**, in this order.
  - `hytel`: role `Software Engineer (Lead, Flinki)`, company `Hytel Pte. Ltd.`, year `March 2026 - Present`, current. `techStack`: React, TypeScript, Node.js, Fastify, PostgreSQL, Prisma, Gemini, Claude, Genkit, Stripe.
    1. Lead the Flinki web app (flinki.co), a sports achievement platform, with a cross-functional team in Agile sprints: planning, daily stand-ups, backlog refinement and code reviews.
    2. The client picked my prototype over the ones other developers built, which helped the company sign Flinki, now its largest project. I later migrated it into the production monorepo (pnpm, Turborepo).
    3. Tune the prompts, context and tool calling behind Flinki's AI chatbot and LLM-powered features, so responses stay on task and grounded in each user's own data.
    4. Built CV Studio, a chat-based AI CV builder, and started the AI chat that turns text, photos and voice notes into achievement posts, tuning their output for quality, safety and cost.
    5. Kept the AI features reliable in production with usage quotas, a kill switch, retries for rate-limit and capacity errors, and logging for failures that used to go unnoticed.
    6. Built Premium billing on Stripe: embedded checkout, webhooks that keep subscriptions in sync through renewals, failed payments and cancellations, plus trials, referrals and admin tools.
    7. Collaborated across the full software development life cycle (SDLC) in a fast-paced startup, delivering features from requirements gathering through release and post-release maintenance.
    8. Spent my first months as a QA engineer on 5 products (CADpractice, Switchboard, Reviva, Mythica and Talent Management System): functional, regression and responsive testing.
  - `inner-sparc-realty`: role `Full Stack Developer (promoted from IT Intern)`, year `March 2025 - March 2026`. `techStack`: Python, Django, SQLite, Tailwind CSS, pandas.
    1. As the only developer, built the Commission Monitoring System: sales records, commission computation, tranche invoices, receivables tracking and a top-sellers board.
    2. Migrated the company's sales and commission records from Excel and rolled the system out to 100+ users; automating invoices and commissions improved operational efficiency by 30%.
    3. Built role-based access for every level from sales agents to the CEO, so each person sees only what they need.
    4. Trained sales managers, team leaders and agents to use the system.
    5. Handled QA myself, testing each feature and release before it reached users.
    6. Served as the company's in-house IT consultant and support.
    7. Contributed to a Leads Management System for tracking buyers through the sales pipeline.

- [ ] **Step 5: `journey.ts`.** Six stages. Only `periodConfirmed: true` periods may reach the chatbot.

  | id | title | org | kind | period | confirmed | note |
  | --- | --- | --- | --- | --- | --- | --- |
  | it-intern | IT Intern | Inner SPARC Realty Corporation | internship | Mar 2025 – May 2025 | false | Started as an IT intern and was promoted to Full Stack Developer. |
  | full-stack-developer | Full Stack Developer | Inner SPARC Realty Corporation | role | Jun 2025 – Mar 2026 | false | Only developer of the Commission Monitoring System, rolled out to 100+ users. |
  | software-engineering-bootcamp | Software Engineering Bootcamp | Hytel | training | Feb 2026 | false | About one month, before joining Hytel. Built the RAG pipeline and ticket OCR for Maneho.ai. |
  | qa-engineer | QA Engineer | Hytel Pte. Ltd. | role | Mar 2026 – May 2026 | false | First months at Hytel: functional, regression and responsive testing on 5 products. |
  | ai-enablement-bootcamp | AI Enablement Bootcamp | Hytel | training | 2026 | true | Taken after joining Hytel. |
  | lead-flinki | Software Engineer (Lead, Flinki) | Hytel Pte. Ltd. | role | Jun 2026 – Present | false | Leads the Flinki web app and tunes its LLM features. |

  Add a file comment: the unconfirmed periods are placeholders the owner will correct.

- [ ] **Step 6: `projects.ts`, existing entries only** (the integrator adds the three client entries; never reorder entries, keep `order` and `category`).
  - `flinki`: role `Lead Engineer`; techStack React, TypeScript, Node.js, Fastify, PostgreSQL, Prisma, Gemini, Claude, Genkit, Stripe; purpose: "An AI-powered sports platform where athletes log achievements and workouts, sync their wearables and build a shareable sports CV. I lead its web app and tune the LLM features behind its chatbot, CV Studio and achievement chat."
  - `commission-monitoring-system`: tagline "Commissions, tranche invoices and receivables, automated for a realty team of 100+."; purpose: "An internal platform that computes agent commissions, generates tranche invoices and tracks receivables for a realty company's 100+ users. Built as the only developer at Inner SPARC Realty; automating invoices and commissions improved operational efficiency by 30%."; techStack adds `pandas`.
  - `maneho-ai`: purpose: "An AI-powered legal traffic assistant that decodes uploaded citations using Cloud Vision OCR and delivers context-aware legal reasoning with RAG over LTO regulations (Vertex AI embeddings, Firestore vector search, Gemini). Built during Hytel's Software Engineering Bootcamp."
  - Update the file's header comment to the new order's home (`showcase.ts`).

- [ ] **Step 7: `resume.ts`.** `resumeKeyProjects`, **verbatim**:
  - Flinki — context `Hytel` — "AI-powered sports platform where athletes log achievements and workouts, sync their wearables and build a shareable sports CV." — stack React, TypeScript, Node.js, Fastify, PostgreSQL, Prisma, Gemini, Claude, Genkit, Stripe
  - Commission Monitoring System — context `Inner SPARC Realty, sole developer` — "Internal platform that computes agent commissions, generates tranche invoices and tracks receivables for a realty company's 100+ users." — stack Python, Django, SQLite, Tailwind CSS, pandas

- [ ] **Step 8: `Resume.tsx`.** Same sections and order as the PDF: name; `AI Engineer | Generative AI, LLM Apps & Full Stack`; contact lines (location + ", Philippines", phone, email, LinkedIn, GitHub, portfolio); SUMMARY; TECHNICAL SKILLS (seven lines, bold group name); EXPERIENCE (role left, dates right, company in italics, bullets); KEY PROJECTS (title left, context right in italics, description, "Stack:" line), then "More of my projects, including client work, are on my portfolio: genessis-contreras.vercel.app"; EDUCATION & TRAINING (degree and years, school and honours in italics, "Training:" line, "Certifications: Introduction to Cybersecurity and Endpoint Security (Cisco)"). Navy section headings with a thin rule, like the PDF. Toolbar gains a "Download PDF" link to `RESUME_PDF_PATH` (`download` attribute); keep Print and Back. Copy the PDF from `C:\Users\genessis contreras\Downloads\Genessis_Contreras_AI_Engineer_Resume.pdf` into `portfolio/public/`.

- [ ] **Step 9: `api/chat.ts`.** Build everything from the data: "Current Role" from `experience` (the `current` entry), a Summary block from `profile.summary`, Training, the BSIT plus earlier education, a CAREER PATH block from `journey` (title, org, note; the period only when confirmed), and projects grouped as WORK PROJECTS (internal + external), PERSONAL PROJECTS, CLIENT PROJECTS (CONFIDENTIAL). Add `client` to `PROJECT_TYPE_LABELS`. Add to the instructions: the experience bullets are written in Genessis's first person, restate them in the third person; for confidential client projects share only what is listed and never a link or client detail. Rewrite the PERSONALITY paragraph to match the new summary (AI engineer; promoted from IT intern; leads Flinki's web app; QA mindset). Keep the existing pronouns, model, limits and handler untouched.

- [ ] **Step 10: site copy.**
  - `About.tsx` intro paragraph: "AI engineer who builds generative AI into real products, with almost 2 years of full-stack experience in TypeScript, React, Node.js and Python."
  - `Contact.tsx` first paragraph (keep the two `ExternalBioLink`s and the second paragraph): "I'm Genessis, an AI engineer based in Cavite, Philippines. I got my start at Inner SPARC Realty, where I was promoted from IT intern after building, as the only developer, a commission monitoring system that 100+ people rely on, improving efficiency by 30%. At Hytel, I worked in QA across five products before leading the web app for Flinki, a sports achievement platform, where I tune its LLM features on Gemini and Claude."
  - `TerminalForm.tsx` placeholders: `Genessis Contreras` and `genessis@company.com`.
  - Search the app for other hard-coded contact details or the old "128" wording inside your files and bring them in line.

- [ ] **Step 11: `HoloPortrait.tsx`.** Use `portrait-desk-640.webp` / `portrait-desk.webp` (640w / 1100w), `width={640} height={800}`, filling the frame: `absolute inset-0 h-full w-full object-cover object-[50%_32%]`; drop the 118% positioning, the drop shadow and the watermark comment. If the files are not there yet, wait for them (Task 0) before deleting the old portraits.

- [ ] **Step 12: verify.** `npm run typecheck` (errors inside Task 2's files are expected while it runs; report them, do not fix them) and `npx tsc -p tsconfig.json --noEmit`.

### Task 2: Showcase (one list, no dead bands, always moving, confidential label)

**Files:**
- Modify: everything under `portfolio/src/components/projects/` and `portfolio/src/components/three/devices/`, `portfolio/src/components/sections/Projects.tsx`, `portfolio/src/index.css` (deck CSS out, float keyframes in), `portfolio/src/stills/*` only if the cell shape needs it
- Delete: `SwipeDeck.tsx`, `DeckDots.tsx`, `NextProjectButton.tsx`, `useDeckScroll.ts`, their tests, and `nextLabel` in `showcaseOrder.ts`
- Tests: only those in these folders, only to compile or to remove tests of deleted code.

**Interfaces — Consumes (from Task 1, land in parallel):** `ProjectType` with `'client'`, `Project.confidential?: boolean`, the three new ids `jungfps`, `carmel-coffee-pos`, `dental-ioulios`.

- [ ] **Step 1: confidential label.** `panelText.ts`: `TYPE_LABELS.client = 'Client Project'`; `metaLine` returns `Client Project · Confidential` when `project.confidential`, else as today. `LiveSiteLink.tsx`: with no `liveUrl` and `confidential`, render a non-interactive pill (lock glyph + "Confidential", `aria-label="Confidential client project, no public link"`) sized like the button beside it. `ProjectDetailsDialog.tsx`: same pill, and never a link for a confidential project.

- [ ] **Step 2: one list at every width.** `ProjectShowcase.tsx` always renders `ZigzagList`; remove the deck branch, `ZIGZAG_QUERY` and the rotate/scroll bookkeeping that only existed for the hand-over (check for other importers first). `ZigzagList.tsx` picks the panel layout by width: `row` from 1024px, `wide` (two text columns) from 720px, and a new `stack` below 720px: single column with the phone type scale (the `slide` density), no sticky button row, logos capped so the stack stays on one row. Below 720px the device cell is full width. Then delete the deck files and everything only they used (deck-only props, layouts and constants in `ProjectPanel.tsx`/`panelText.ts`, `deck-text` in `index.css`).

- [ ] **Step 3: no dead bands.** `ZIGZAG_CELL_ASPECT = '4.6 / 3'` (the 3D composition's shape in `framing.ts`, so the devices keep their size). Row padding about a third of today's (`py-8`, `lg:py-6`), list bottom padding `pb-10`, and close the band between the section header and the first row (`Projects.tsx` header `pb-2`, first row without top padding). Update the constant's comment: the owner chose shorter rows on 2026-12-22, accepting cropped backdrop art.

- [ ] **Step 4: idle float on the live devices.** In `deviceMotion.ts` add a continuous idle motion on top of the springs: a slow vertical bob and a slight yaw sway, the companion device out of phase with the main one, eased in over about 600ms after an intro or a slide switch. Add `setIdle(enabled: boolean)` to `DeviceMotion` and `DeviceScene`; `update()` reports moving while idle is on. `DeviceStage.tsx` calls `setIdle(!reduceMotion)` and keeps drawing while in view. Start from: bob ±0.03 world units over 5.2s, sway ±0.03 rad over 7.6s; tune by eye so it reads as alive, not seasick.

- [ ] **Step 5: floating stills, hidden under the live stage.** `index.css`: `@keyframes still-float` (translateY 0 → -1.4%), class `still-float` (6s, ease-in-out, infinite, alternate), off under `prefers-reduced-motion: reduce`. `DeviceCell` applies it to the still only while the cell is on screen; odd rows start half a cycle later. `LiveStage` reports `onShowingChange(showing: boolean)`; `ZigzagList` passes `covered` to the active row's `DeviceCell`, whose still fades out 200ms after the stage starts fading in and returns at once when the stage leaves.

- [ ] **Step 6: backdrops for the new projects.** Add `jungfps`, `carmel-coffee-pos` and `dental-ioulios` to `PROJECT_BACKDROPS`, each an existing scene in colours sampled from its screenshot in `portfolio/public/projects/` (dark and light palettes). No project may use the same scene as the row before or after it (rows 11–14 are Flux `monitor`, JungFPS, Carmel, Dental).

- [ ] **Step 7: verify.** `npm run typecheck`; errors inside Task 1's files are expected while it runs: report, don't fix. Then look at the section at 1366x768 and 390x844 with `scratchpad\tools\shot.mjs` (short runs, one browser at a time) and fix what is visibly wrong.

### Task 3: Integration (the session lead)

- [ ] Add the three client entries to `projects.ts` from the assets agent's facts: `jungfps` (laptop+phone, order 7), `carmel-coffee-pos` (laptop+tablet, order 8), `dental-ioulios` (pc+phone, order 9); `category: 'engineering'`, `type: 'client'`, `confidential: true`, no `liveUrl`.
- [ ] `npm run stills` (re-renders all 28 stills for the new order and finishes).
- [ ] `npm run typecheck`, `npx tsc -p tsconfig.json --noEmit`, `npm run build`.
- [ ] Screenshots: desktop 1366x768 and phone 390x844 of Projects, Experience, Contact, `/contact`, `/resume`; check Review Focus 1–4; read the built system prompt for 5.
- [ ] Report to the owner, with the mockup page, the stash note and what the QA pass should cover.
