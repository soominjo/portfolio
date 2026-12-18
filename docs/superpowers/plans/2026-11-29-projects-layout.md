# Featured Projects Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the pinned Featured Projects scroll with layout A (zigzag list) from 720px wide and M2 (swipe deck with the Next preview pill) below it, in the user's new order, with one live 3D stage and stills everywhere else.

**Architecture:** `ProjectShowcase` orders the projects (a list of ids), builds device slides with finishes by position, and renders either `ZigzagList` or `SwipeDeck` from one media query. Both lay out rows or slides that show each project's still in a `DeviceCell`; a single `LiveStage` layer (animated backdrop + `DeviceStage`) moves over the active project's cell. The pinned stage, progress bar and height fit are retired.

**Tech Stack:** React 19, TypeScript, Tailwind v4, framer-motion, three.js (via `DeviceStage` from `device-pairs`), Vitest + Testing Library, headless Edge over CDP for browser checks.

**Spec:** `docs/superpowers/specs/2026-11-29-projects-layout-design.md` (read it first; this plan argues from it).

## Global Constraints

- Start only after `feat/device-pairs` is merged into main; rebase this branch onto main first (Task 0).
- Breakpoints: zigzag from `45rem` (720px, Tailwind `--breakpoint-tab`), deck below; inside the zigzag, desktop from `64rem` (1024px, `lg`).
- Order (ids): `flinki`, `switchboard`, `cadpractice`, `commission-monitoring-system`, `unwnd-cafe`, `leads-management-system`, `maneho-ai`, `flux-fitness-tracker`, `tms`, `mythica`, `reviva`.
- Short names on the Next pill only: CMS, LMS, TMS, Flux. Accessible name: visible words plus the full title, e.g. "Next: CMS, Commission Monitoring System".
- Finishes by position: `silver, black, white` repeating. Neighbours never share a finish or a device pair.
- Do not move or reorder entries in `shared/data/projects.ts` (Agent 1 edits them in parallel); keep `order` and `category` (the chat API and résumé use them).
- Exactly one `DeviceStage` (one WebGL context) at a time; every other project shows its still.
- Deck numbers: media `clamp(152px, calc(100svh - 508px), 332px)`, `calc(100svh - 483px)` at `max-height: 700px`; bottom strip 102px, chat orb column 104px; Previous 44px; Next pill 48px; thumbnail 46×36 (40×36 under 380px); slide content ends ≥ 4px above the controls.
- Colours: Next pill `#22d3ee` / text `#04121a` (dark), `#0e7490` / white (light); dots past `#6366f1`, upcoming `#64748b`, current `#22d3ee` (dark) / `#0891b2` (light); focus ring 2px, `#f8fafc` (dark) / `#0f172a` (light), offset 3px.
- Zigzag numbers: desktop `5fr / 7fr`, gap 56px, column up to 1240px; tablet devices 90% wide, alternating; rows fade up 28px over 0.7s, none with reduced motion.
- Short screens in the deck: under 620px tall the media box may shrink to 120px and the stack keeps to one row (QA chips: two, then "+N more"); under 520px tall the media box hides, and from 560px wide the text takes the two-column arrangement; anything still too tall scrolls inside the slide's text block.
- Open questions (spec, "Open questions for the user"), as Master answered them on 2026-11-29 while the asks stay open for the user. If the user answers differently on the page, follow the user and tell Master.
  - Mirroring on odd zigzag rows: in, as Task 5b.
  - The zigzag cell's height (the user's own answer to n4, 2026-12-07: taller rows so more of each scene shows): one value, `ZIGZAG_CELL_ASPECT`, starting at `'1 / 1'` and settled in Task 11, Step 3b. The labels stay inside the cell and clear of the `01 / 11` line. There is no pause before QA.
- No new dependencies. Coverage stays ≥ 80% (lines, functions, branches, statements). Frame time no worse than main, measured back to back.
- Run Vitest from PowerShell (`C:\...` path), never from Bash. Commit messages: conventional title, then one line per file saying why; no AI credit lines.

## Review Focus

- **Crossing 720px** (rotating a tablet, resizing a window) keeps the project you were on, and an open View more dialog stays open. Test: Task 8.
- **A fast scroll through the zigzag** never shows one project's pair in another project's cell: the live stage stays hidden until it has moved and switched. Test: Task 5.
- **A still that fails to load** falls back to the desktop screenshot instead of a broken image. Test: Task 4.
- **Big text** (200% zoom, or 320px reflow): deck text scrolls inside its slide instead of running under the controls. Test: Task 7, plus the 320×568 browser check in Task 11.
- **Find in page, or focus landing on another slide,** moves the deck there and updates the index and the Next label. Test: Task 7.

---

### Task 0: Rebase and set up

**Files:** none changed.

- [ ] **Step 1: Confirm device-pairs is merged**

Run: `git -C "C:/portfolio" log --oneline -1 origin/main` after `git -C "C:/portfolio" fetch origin`
Expected: main contains device-pairs' commits (`git -C "C:/portfolio" branch -r --contains 9b68c1d` lists `origin/main`; if QA changed it, check the latest device-pairs sha from `flow show device-pairs`).

- [ ] **Step 2: Rebase**

Run: `git -C "C:/portfolio-worktrees/projects-layout" rebase origin/main`
Expected: the two docs commits replay cleanly.

- [ ] **Step 3: Re-check the device-pairs API the plan relies on**

`Project.devices`, `Project.devicesImageUrl`, `Project.tabletImageUrl`, `DeviceSlide` (`devices`, `stillUrl`, `finish`), `DeviceStage` props (`slides`, `activeIndex`, `fallback`, `className`), `ScreenshotFallback({ slide })`, `npm run stills`. If any changed, update this plan before Task 1.

- [ ] **Step 4: Install**

Run (PowerShell): `Set-Location C:\portfolio-worktrees\projects-layout; npm ci; Set-Location portfolio; npm ci`
Expected: both finish; `npx vitest run` passes on the rebased tree before any change.

---

### Task 1: Order, short names and finishes by position

**Files:**
- Create: `shared/data/showcase.ts`
- Modify: `portfolio/src/components/projects/showcaseOrder.ts` (rewrite), `portfolio/src/components/projects/deviceSlides.ts`, `portfolio/src/stills/main.ts`, `portfolio/src/components/projects/projectData.test.ts`, `portfolio/src/components/projects/deviceSlides.test.ts`
- Create: `portfolio/src/components/projects/showcaseOrder.test.ts`
- Re-render: `portfolio/public/projects/devices/*.webp`

**Interfaces:**
- Produces: `SHOWCASE_ORDER: readonly string[]`, `NEXT_LABELS: Readonly<Record<string, string>>` (shared/data/showcase.ts); `orderForShowcase(projects: readonly Project[], order?: readonly string[]): Project[]`, `finishAt(position: number): DeviceFinish`, `nextLabel(project: Pick<Project, 'id' | 'title'>): string` (showcaseOrder.ts); `toDeviceSlide(project: Project, position: number): DeviceSlide` (deviceSlides.ts).
- Removes: `groupShowcase`, `ShowcaseGroup`.

- [ ] **Step 1: Write the failing tests** in `showcaseOrder.test.ts`

```ts
it('orders projects by the id list, whatever order they come in', () => {
  expect(orderForShowcase([C, A, B], ['a', 'b', 'c']).map((p) => p.id)).toEqual(['a', 'b', 'c'])
})
it('puts projects missing from the list last, in their given order', () => {
  expect(orderForShowcase([X, B, A], ['a', 'b']).map((p) => p.id)).toEqual(['a', 'b', 'x'])
})
it('cycles finishes silver, black, white by position', () => {
  expect([0, 1, 2, 3, 4].map(finishAt)).toEqual(['silver', 'black', 'white', 'silver', 'black'])
})
it('uses the short name for the Next button where there is one', () => {
  expect(nextLabel({ id: 'commission-monitoring-system', title: 'Commission Monitoring System' })).toBe('CMS')
  expect(nextLabel({ id: 'mythica', title: 'Mythica' })).toBe('Mythica')
})
```

In `projectData.test.ts`: replace the 2026-11-10 `SHOWCASE_IDS` with the order from Global Constraints and assert
`orderForShowcase(featuredProjects).map((p) => p.id)` equals it; assert `SHOWCASE_ORDER` lists every featured id once and no unknown id;
assert no two neighbours in showcase order share `devices`; assert every featured title longer than 18 characters has a `NEXT_LABELS` entry,
and every `NEXT_LABELS` key is a featured id. Delete the "never puts the same finish on neighbouring projects" data assertion
(finishes no longer come from data). In `deviceSlides.test.ts`: `toDeviceSlide(project, 4).finish` is `'black'` and position 2 gives `'white'`.

- [ ] **Step 2: Run them to see them fail**

Run (PowerShell, in `portfolio/`): `npx vitest run src/components/projects/showcaseOrder.test.ts src/components/projects/projectData.test.ts src/components/projects/deviceSlides.test.ts`
Expected: FAIL (missing exports, old order).

- [ ] **Step 3: Implement**

`shared/data/showcase.ts` holds the two constants with a comment naming the user's 2026-11-28 order. `orderForShowcase` sorts listed ids by list index and appends the rest stably. `finishAt` indexes `['silver', 'black', 'white']` by `position % 3`. `toDeviceSlide` takes `position` and sets `finish: finishAt(position)`; every caller passes the index from the ordered list. In `src/stills/main.ts`, render `orderForShowcase(featured)` and pass each project's index to `toDeviceSlide`.

- [ ] **Step 4: Run the tests and the whole suite**

Run: `npx vitest run`
Expected: PASS (fix callers that still pass one argument to `toDeviceSlide`).

- [ ] **Step 5: Re-render the stills**

Run (PowerShell, in `portfolio/`): `npm run stills`
Expected: "Rendered 11 stills."; `git status` shows changed stills for cadpractice, commission-monitoring-system, unwnd-cafe, leads-management-system, maneho-ai and flux-fitness-tracker (finishes changed). Open two changed files to check the finish by eye.

- [ ] **Step 6: Commit**

```bash
git add shared/data/showcase.ts portfolio/src/components/projects portfolio/src/stills/main.ts portfolio/public/projects/devices
git commit -m "feat: order the showcase by the user's list and cycle finishes by position"
```

---

### Task 2: Panel for three layouts

**Files:**
- Modify: `portfolio/src/index.css` (add `@theme { --breakpoint-tab: 45rem; }`), `portfolio/src/components/projects/TechStack.tsx`, `portfolio/src/components/projects/panelText.ts`, `portfolio/src/components/projects/ProjectPanel.tsx`
- Test: `TechStack.test.tsx`, `ProjectPanel.test.tsx`, create `panelText.test.ts`

**Interfaces:**
- Produces: `type PanelLayout = 'row' | 'wide' | 'slide'`; `ProjectPanel({ project, index, total, layout, stackVisible = true, maxChips, onOpenDetails })`; `TechStack({ items, variant, visible, maxIcons = 6, maxChips = 4 })`; `type PanelDensity = 'regular' | 'slide'`; `titleSizeClass(title: string, density?: PanelDensity): string`; `categoryLabel(category: ProjectCategory): string` (`'Engineering'` / `'QA Engineering'`).
- Removes: `fit` and `active` and `onFocusInactive` props, the `VISIBILITY` stacking classes, `PanelDensity` `'compact'`.

- [ ] **Step 1: Write the failing tests**

```ts
// TechStack
it('shows at most maxIcons logos, then +N more', () => { /* 7 items, maxIcons 5 → 5 tiles and "+2 more" */ })
it('shows at most maxChips chips, then +N more', () => { /* 4 QA items, maxChips 2 → 2 chips and "+2 more" */ })
// panelText
it('sizes slide titles like the phone mockup', () => {
  expect(titleSizeClass('Flinki', 'slide')).toContain('text-[42px]')
  expect(titleSizeClass('Commission Monitoring System', 'slide')).toContain('text-[26px]')
})
it('names categories', () => { expect(categoryLabel('qa')).toBe('QA Engineering') })
// ProjectPanel
it('shows the category on the index line only in the slide layout', () => { /* slide: "03 / 11 · QA Engineering"; row: "03 / 11" */ })
it('puts the stack and buttons in a second column in the wide layout', () => { /* within [data-column="2"] */ })
it('shows at most five logos in the slide layout', () => { /* 7-item stack → "+2 more" */ })
it('is never hidden: no aria-hidden, no opacity-0 classes', () => {})
it('opens the details for its project', () => { /* click View more → onOpenDetails(project) */ })
```

- [ ] **Step 2: Run to see them fail**

Run: `npx vitest run src/components/projects/TechStack.test.tsx src/components/projects/ProjectPanel.test.tsx src/components/projects/panelText.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement**

`slide` titles: 42/32/26px, and 36/28/24px under `[@media(max-height:700px)]` (same length thresholds as today, 12 and 18). `slide` layout: index line with ` · {categoryLabel}`, tagline 15px (14px at `max-height: 700px`), `maxIcons` 5, meta letter spacing `0.06em` under 380px. `wide`: a two-column grid, `data-column="1"` (index, meta, title, tagline) and `data-column="2"` (stack, buttons). `row`: today's regular look.

- [ ] **Step 4: Run the tests**

Expected: PASS.

- [ ] **Step 5: Commit**

`feat: one project panel for desktop rows, tablet rows and phone slides`

---

### Task 3: The Next pill with its preview

**Files:**
- Create: `portfolio/src/components/projects/NextProjectButton.tsx`, `NextProjectButton.test.tsx`

**Interfaces:**
- Consumes: `nextLabel` (Task 1).
- Produces: `NextProjectButton({ next, atEnd, onClick }: { readonly next: Project; readonly atEnd: boolean; readonly onClick: () => void })`.

- [ ] **Step 1: Write the failing tests**

```ts
it('names the next project by its short name, and the full name for screen readers', () => {
  render(<NextProjectButton next={CMS} atEnd={false} onClick={vi.fn()} />)
  expect(screen.getByRole('button', { name: 'Next: CMS, Commission Monitoring System' })).toBeInTheDocument()
  expect(screen.getByText('Commission Monitoring System')).toHaveClass('sr-only')
})
it('reads Back to first on the last project, with a loop icon', () => {
  render(<NextProjectButton next={FLINKI} atEnd onClick={vi.fn()} />)
  expect(screen.getByRole('button', { name: 'Back to first: Flinki' })).toBeInTheDocument()
  expect(screen.getByTestId('next-loop-icon')).toBeInTheDocument()
})
it('shows a thumbnail of the next project, hidden from screen readers', () => { /* img src = next.imageUrl, alt "" */ })
it('is at least 48px tall', () => { /* class min-h-12 */ })
it('calls onClick', () => {})
```

- [ ] **Step 2: Run to see them fail** — Run: `npx vitest run src/components/projects/NextProjectButton.test.tsx`; Expected: FAIL.

- [ ] **Step 3: Implement**

Markup: `<button>` with a thumbnail (`object-cover`, `object-position` from `screenFocusX`), `<span>` label in mono capitals (`Next` / `Back to first`), `<span class="sr-only">:</span>`, the visible `nextLabel(next)`, then `<span class="sr-only">, {next.title}</span>` only when the short name differs, then a chevron or the loop icon. Colours, sizes, the focus ring and the 380px narrow rule from Global Constraints. Re-key the text and thumbnail on `next.id` with a 0.28s fade-in that `motion-reduce:animate-none` turns off.

- [ ] **Step 4: Run the tests** — Expected: PASS.

- [ ] **Step 5: Commit** — `feat: a Next button that previews the next project`

---

### Task 4: Device cell: the still on a static glow

**Files:**
- Create: `portfolio/src/components/projects/DeviceCell.tsx`, `DeviceCell.test.tsx`, `portfolio/src/components/projects/backdrops/cellGlow.ts`, `cellGlow.test.ts`
- Modify: `portfolio/src/components/projects/ScreenshotFallback.tsx`, `ScreenshotFallback.test.tsx`
- Delete: `portfolio/src/components/projects/StageBackground.tsx`

**Interfaces:**
- Produces: `DeviceCell({ slide, theme, className, ref }: { readonly slide: DeviceSlide; readonly theme: Theme; readonly className?: string; readonly ref?: Ref<HTMLDivElement> })`; `cellGlowStyle(projectId: string, theme: Theme): CSSProperties`.

- [ ] **Step 1: Write the failing tests**

```ts
it('shows the still lazily, sized so nothing shifts', () => { /* img loading="lazy" decoding="async" width=1380 height=900 */ })
it('falls back to the desktop screenshot when the still fails to load', () => {
  // fireEvent.error(still) → an img with src slide.desktopUrl
})
it('colours its glow from the project backdrop palette', () => { /* backgroundImage contains the palette glow rgba */ })
it('uses a neutral indigo glow for a project without a palette', () => {})
```

- [ ] **Step 2: Run to see them fail** — Expected: FAIL.

- [ ] **Step 3: Implement** — `ScreenshotFallback` adds `loading`, `decoding`, `width`, `height` and an `onError` that switches to the desktop screenshot. `cellGlowStyle` reads `backdropFor(id)?.palettes[theme]` (`glow`, `corner`) into two radial gradients. `DeviceCell` is a relative box with the glow and `<ScreenshotFallback>`; it forwards `ref` to the box.

- [ ] **Step 4: Run the tests** — Expected: PASS.

- [ ] **Step 5: Commit** — `feat: show each project's still on a glow in its own colours`

---

### Task 5: Live stage: one 3D view that moves to the active cell

**Files:**
- Create: `portfolio/src/components/projects/stageBox.ts`, `stageBox.test.ts`, `LiveStage.tsx`, `LiveStage.test.tsx`
- Modify: `portfolio/src/components/three/devices/DeviceStage.tsx`, `DeviceStage.test.tsx`

**Interfaces:**
- Produces: `interface StageBox { left: number; top: number; width: number; height: number }`; `placeOver(container: DOMRectReadOnly, target: DOMRectReadOnly): StageBox`; `LiveStage({ container, target, slides, activeIndex, theme, hidden = false }: { readonly container: RefObject<HTMLElement | null>; readonly target: HTMLElement | null; readonly slides: readonly DeviceSlide[]; readonly activeIndex: number; readonly theme: Theme; readonly hidden?: boolean })`.

- [ ] **Step 1: Write the failing tests**

```ts
it('places the stage over the target, relative to its container', () => {
  expect(placeOver(rect(100, 2000, 1200, 4000), rect(700, 2600, 500, 330))).toEqual({ left: 600, top: 600, width: 500, height: 330 })
})
it('sizes and positions itself over the target cell', () => { /* stub getBoundingClientRect; style left/top/width/height */ })
it('stays hidden until it has moved to a new target', () => {
  // rerender with a new target → root has data-settled="false" and opacity-0 before the next frame
})
it('hides while hidden is true', () => {})
it('gives DeviceStage the slides and active index, and no fallback', () => { /* mocked DeviceStage records props; fallback === null */ })
it('passes the active project to the backdrop with the theme', () => {})
// DeviceStage
it('resizes the scene when its container resizes', () => { /* stub ResizeObserver; fire callback → scene.resize(w, h) */ })
```

- [ ] **Step 2: Run to see them fail** — Expected: FAIL.

- [ ] **Step 3: Implement**

`placeOver` subtracts the container rect from the target rect. `LiveStage` keeps `box` and `settled` state. On a new target it sets `settled` false, measures (also through a guarded `ResizeObserver` on container and target), applies `box`, and sets `settled` true on the next animation frame. Its root is `absolute`, `pointer-events-none`, `aria-hidden`, with `opacity-0` unless `settled && !hidden`, and `transition-opacity duration-200 motion-reduce:transition-none`. Inside are lazy `ProjectBackdrop` (its `cellRef` is the root, so the scene clips to the cell; root `overflow-hidden`, rounded like the cell) and lazy `DeviceStage` with `fallback={null}`, both in `DecorativeBoundary` and `Suspense`. `DeviceStage`'s `fit` also runs from a `ResizeObserver` on its container, when `ResizeObserver` exists.

- [ ] **Step 4: Run the tests** — Expected: PASS (and DeviceStage's existing tests).

- [ ] **Step 5: Commit** — `feat: one live 3D stage that follows the project on screen`

---

### Task 5b: Mirrored pairs on odd zigzag rows (in: Master's answer to ask n3, 2026-11-29; skip only if the user answers "Keep one orientation")

**Files:**
- Modify (device-pairs code, merged by now): `portfolio/src/components/three/devices/deviceTypes.ts`, `pairLayout.ts`, `deviceRig.ts`, `deviceMotion.ts`, `portfolio/src/stills/stillSpec.ts`, `portfolio/src/stills/main.ts`, `portfolio/src/components/projects/deviceSlides.ts`
- Test: `pairLayout.test.ts`, `deviceScene.test.ts`, `stillSpec.test.ts`, `deviceSlides.test.ts`
- Render: `portfolio/public/projects/devices/<id>-mirrored.webp` (11 files)

**Interfaces:**
- Produces: `DeviceSlide.mirrored: boolean`; `toDeviceSlide(project: Project, position: number, options?: { mirrored?: boolean }): DeviceSlide` (a mirrored slide's `stillUrl` is `stillPath(id, true)`); `stillPath(projectId: string, mirrored?: boolean): string` → `/projects/devices/<id>.webp` or `/projects/devices/<id>-mirrored.webp`.

- [ ] **Step 1: Write the failing tests**
  - A mirrored pair's spots are the plain pair's with `x` negated.
  - The rig turns by `+RIG_TURN_Y` when mirrored.
  - Screen textures are not flipped.
  - `stillPath('flinki', true)` is `/projects/devices/flinki-mirrored.webp`.
  - The stills page lists 22 renders.
  - `toDeviceSlide(p, 1, { mirrored: true }).stillUrl` ends in `-mirrored.webp`.
- [ ] **Step 2: Run to see them fail** — Expected: FAIL.
- [ ] **Step 3: Implement**
  - Mirroring moves things only: negate the companion's and main device's `x`, and flip the rig turn and the intro's spring side. Never scale by −1, which would flip the screens.
  - `ProjectShowcase` (Task 8) builds zigzag slides with `mirrored: i % 2 === 1`, and deck slides without it.
- [ ] **Step 4: Run the tests, then `npm run stills`** — Expected: PASS; "Rendered 22 stills."; check two mirrored stills by eye.
- [ ] **Step 5: Commit** — `feat: mirror the device pair on rows where the devices sit left`

---

### Task 6: Zigzag list

**Files:**
- Create: `portfolio/src/components/projects/showcaseTypes.ts`, `ZigzagList.tsx`, `ZigzagList.test.tsx`

**Interfaces:**
- Consumes: `ProjectPanel`, `DeviceCell`, `LiveStage`, `useActiveStep`.
- Produces: `interface ShowcaseLayoutProps { readonly projects: readonly Project[]; readonly slides: readonly DeviceSlide[]; readonly theme: Theme; readonly startIndex: number; readonly onActiveChange: (index: number) => void; readonly onOpenDetails: (project: Project) => void }`; `ZigzagList(props: ShowcaseLayoutProps)`; `export const DESKTOP_ROWS_QUERY = '(min-width: 64rem)'`; `export const ZIGZAG_CELL_ASPECT = '1 / 1'` (the one value Task 11 tunes so each backdrop scene shows; the rows are taller than mockup A's by the user's choice).

- [ ] **Step 1: Write the failing tests**

```ts
it('lists every project in order, as articles in one list', () => { /* list "Projects", 11 articles by heading */ })
it('swaps sides on every row', () => { /* rows[0] data-text-side="left", rows[1] "right", rows[2] "left" */ })
it('uses the wide panel below 1024px and the row panel above', () => { /* mockMediaQueries({ [DESKTOP_ROWS_QUERY]: false }) → data-layout="wide" */ })
it('puts the live stage on the row crossing the middle of the screen', () => {
  // intersection.byId = { 'project-row-cadpractice': true } → LiveStage mock target is that row's cell; activeIndex 2; onActiveChange(2)
})
it('shows a still in every cell', () => { /* 11 imgs with alt "<title> on …" */ })
it('keeps every project reachable by keyboard in reading order', () => { /* View more buttons in document order */ })
```

- [ ] **Step 2: Run to see them fail** — Expected: FAIL.

- [ ] **Step 3: Implement**

`<div ref={container} class="relative">` around `<ol role="list" aria-label="Projects">`. Each row is a `motion.li` (id `project-row-<id>`, initial `{ opacity: 0, y: 28 }`, `whileInView` `{ opacity: 1, y: 0 }`, `viewport={{ once: true, amount: 0.15 }}`, 0.7s, site easing, inside `MotionConfig reducedMotion="user"`). Inside each row: `<article aria-labelledby>`, then a grid: `lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]` with the order flipped on odd rows. Below `lg` the cell comes first at 90% width, `ml-auto` on odd rows. Keep cell refs in an array; `useActiveStep` on the row ids (memoised) gives the active index; report it through `onActiveChange`, and pass `cells[active]` to `LiveStage`. The section's column is `max-w-[1240px]`.

- [ ] **Step 4: Run the tests** — Expected: PASS.

- [ ] **Step 5: Commit** — `feat: the zigzag list for desktop and tablet`

---

### Task 7: Swipe deck

**Files:**
- Create: `portfolio/src/components/projects/useDeckScroll.ts`, `useDeckScroll.test.tsx`, `DeckDots.tsx`, `DeckDots.test.tsx`, `SwipeDeck.tsx`, `SwipeDeck.test.tsx`

**Interfaces:**
- Consumes: `ShowcaseLayoutProps` (Task 6), `ProjectPanel`, `DeviceCell`, `LiveStage`, `NextProjectButton`.
- Produces: `nearestSlide(scrollLeft: number, rests: readonly number[]): number`; `useDeckScroll(track: RefObject<HTMLElement | null>, options: { startIndex: number; onIndexChange?: (index: number) => void }): { index: number; scrolling: boolean; goTo: (index: number, smooth?: boolean) => void }`; `DeckDots({ count, index, onGo }: { readonly count: number; readonly index: number; readonly onGo: (index: number) => void })`; `SwipeDeck(props: ShowcaseLayoutProps)`.

- [ ] **Step 1: Write the failing tests**

```ts
// useDeckScroll
it('picks the slide whose rest is nearest the scroll position', () => {
  expect(nearestSlide(330, [0, 390, 780])).toBe(1)
  expect(nearestSlide(0, [0, 390, 780])).toBe(0)
})
it('follows the track when something else scrolls it (find in page, focus)', () => {
  // set offsetLeft on slides, set track.scrollLeft = 780, dispatch scroll → index 2, onIndexChange(2)
})
it('reports scrolling until the scroll ends', () => { /* scroll → scrolling true; scrollend → false */ })
it('moves with the arrow keys', () => { /* keydown ArrowRight on track → scrollTo({ left: rest[1] }) */ })
it('jumps instead of gliding with reduced motion', () => { /* reducedMotion.value = true → behavior 'instant' */ })
// DeckDots
it('is a pointer shortcut hidden from screen readers and the tab order', () => { /* aria-hidden, buttons tabIndex -1 */ })
it('marks past, current and upcoming dots', () => { /* data-state */ })
// SwipeDeck
it('shows every project as a slide that screen readers can read', () => { /* 11 articles, aria-roledescription "slide", labels "1 of 11: Flinki"; none aria-hidden or inert */ })
it('starts at startIndex', () => {})
it('previews the next project and moves to it', () => { /* Next named "Next: Switchboard" on 01; click → scrollTo slide 1 */ })
it('offers Back to first on the last project', () => { /* startIndex 10 → "Back to first: Flinki"; click → scrollTo 0 */ })
it('keeps Previous usable but disables it on the first project', () => {})
it('brings a slide into view when focus lands in it', () => { /* focus slide 4's View more → scrollTo slide 4, instant */ })
it('hides the live stage while the track scrolls', () => { /* LiveStage mock hidden=true during scroll */ })
it('lets long text scroll inside its slide instead of running under the controls', () => { /* text block has overflow-y-auto and the max-height class */ })
it('steps down on short screens', () => {
  // media box carries the [@media(max-height:619px)] 120px rule and the [@media(max-height:519px)] hidden rule;
  // the panel switches to layout "wide" when useMediaQuery('(max-height: 519px) and (min-width: 560px)') matches
})
it('keeps QA chips to one row on short screens', () => { /* short-screen query true → two chips and "+2 more" */ })
```

- [ ] **Step 2: Run to see them fail** — Expected: FAIL.

- [ ] **Step 3: Implement**

`useDeckScroll` reads each slide's rest as `offsetLeft - scrollPaddingLeft` and listens to `scroll`, setting the index through `nearestSlide` on the next animation frame. It sets `scrolling` true on scroll and false on `scrollend`, or after 150ms of quiet where `scrollend` is missing. `goTo` calls `scrollTo({ left, behavior })`. On mount the hook jumps (no glide) to `startIndex`, and every index change reaches `onIndexChange`; `SwipeDeck` passes its `onActiveChange` there. Mouse drag (pointer type `mouse` only) follows the mockup's `attachDeck` in `m2-swipe-deck.html`: snapping off while dragging, ±48px or 0.35px/ms to change slide, and the click that ends a drag swallowed. `ArrowLeft`/`ArrowRight` on the track call `goTo`.

`SwipeDeck`'s stage is `relative h-svh pt-16`, with a track `flex overflow-x-auto snap-x snap-mandatory`. Each slide is `snap-start [scroll-snap-stop:always]` and holds:
- the media `DeviceCell`, using the media height and 16px margins from Global Constraints, shrinking to 120px under `[@media(max-height:619px)]` and hidden under `[@media(max-height:519px)]`;
- the panel in a text block with `overflow-y-auto` and a max height that stops 4px above the 102px strip:
  - `layout="slide"`, or `"wide"` when `(max-height: 519px) and (min-width: 560px)` matches;
  - `stackVisible={i === index}`;
  - one stack row on short screens: chips capped at 2 via a `maxChips` prop on `TechStack` (default 4).

Each slide's `onFocus` calls `goTo(i, false)` when `i !== index`. The bottom strip sits `absolute left-4 right-[104px] bottom-2.5`: a 44px row with Previous (`aria-label="Previous project"`, outlined, muted icon `#94a3b8` dark / `#475569` light, disabled on 0, the Global Constraints focus ring) and `DeckDots`, then `NextProjectButton` (with `next = projects[(index + 1) % n]` and `atEnd = index === n - 1`). `LiveStage` gets the stage as its container, the current slide's cell as its target, and `hidden={scrolling}`.

- [ ] **Step 4: Run the tests** — Expected: PASS.

- [ ] **Step 5: Commit** — `feat: the swipe deck for phones, with the Next preview pill`

---

### Task 8: The showcase switch; retire the pinned stage

**Files:**
- Modify: `portfolio/src/components/projects/ProjectShowcase.tsx` (rewrite), `ProjectShowcase.test.tsx` (rewrite)
- Delete: `ProgressRail.tsx`, `ProgressRail.test.tsx`, `showcaseGeometry.ts`, `showcaseGeometry.test.ts`, `useViewportFit.ts`, `useViewportFit.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 6, 7.
- Produces: `export const ZIGZAG_QUERY = '(min-width: 45rem)'`; `ProjectShowcase({ projects, theme = 'dark' })` (same signature as today).

- [ ] **Step 1: Write the failing tests**

```ts
it('shows the zigzag list from 720px and the swipe deck below', () => { /* mockMediaQueries */ })
it('orders projects by the showcase list', () => {})
it('gives each slide its finish by position', () => { /* LiveStage/DeviceStage mock slides[2].finish === 'white' */ })
it('keeps the project you were on when the layout changes', () => {
  // zigzag active 5 (intersection) → change query to phone → deck starts at 5
})
it('keeps an open View more dialog open across the change', () => {})
it('renders one live stage only', () => { /* one device-stage mock */ })
```

- [ ] **Step 2: Run to see them fail** — Expected: FAIL.

- [ ] **Step 3: Implement** — `ProjectShowcase` orders the projects and builds slides with positions, adding `mirrored: i % 2 === 1` for the zigzag when Task 5b was done. It holds `active` (from `onActiveChange`) and `details`. It renders one layout via `useMediaQuery(ZIGZAG_QUERY)`, passing `startIndex={active}`, plus `ProjectDetailsDialog` outside both layouts. Delete the retired files and anything only they used.

- [ ] **Step 4: Run the whole suite, lint and types**

Run (PowerShell, `portfolio/`): `npx vitest run; npm run lint; npm run typecheck`
Expected: all pass, with no reference to the deleted modules.

- [ ] **Step 5: Commit** — `refactor: swap the pinned stage for the zigzag list and the swipe deck`

---

### Task 9: Drop `deviceFinish` from the data

**Files:**
- Modify: `shared/types/project.ts`, `shared/data/projects.ts` (delete the 11 `deviceFinish:` lines and update the top comment), `portfolio/src/components/projects/testProjects.ts`, and test fixtures that set it.

- [ ] **Step 1: Delete the field from the type**, then run `npm run typecheck`. Expected: errors only at the places listed above.
- [ ] **Step 2: Delete those lines** (do not move entries). If `project-screens` merged first, rebase now and keep its added lines.
- [ ] **Step 3: Run** `npx vitest run; npm run typecheck`. Expected: PASS.
- [ ] **Step 4: Commit** — `refactor: drop deviceFinish now that finishes follow the showcase position`

---

### Task 10: docs/DESIGN.md, Projects Showcase

**Files:** Modify `docs/DESIGN.md` (the Projects Showcase section only).

- [ ] **Step 1: Rewrite the section** from the spec. Cover:
  - the two layouts and the 720px and 1024px breakpoints, with the reasons;
  - the order list and where it lives, the short names and their accessible names, finishes by position;
  - the zigzag rows and their fade;
  - the deck's numbers, controls, keys, focus behaviour and very short screens;
  - the live stage (one 3D view, stills elsewhere, backdrop clipped to the live cell);
  - the stills and when to re-run them;
  - reduced motion and no WebGL.

  Remove the pinned scroll and the progress bar.
- [ ] **Step 2: Check every name in it exists:** `grep` each file and export the section names. Expected: all found.
- [ ] **Step 3: Commit** — `docs: describe the zigzag list and the swipe deck`

---

### Task 11: Verify in the browser, measure, hand to QA

**Files:** none in the repo (scripts in the session scratchpad).

- [ ] **Step 1: CI checks** — Run (PowerShell, `portfolio/`): `npm run build; npx vitest run --coverage; npm run lint`. Expected: build passes; coverage ≥ 80% on all four measures; no lint errors.
- [ ] **Step 2: Browser checks** on a production build (`npx vite preview --port 5197 --strictPort`) in headless Edge on the GPU, adapting the mockup checker. Sizes: 320x568, 375x548, 360x740, 390x844, 390x664, 640x360, 768x1024, 1024x768, 1440x900; themes dark and light. Expected, with no issues:
  - no sideways scroll;
  - in the deck, no control in the 96px orb corner, and slide content at least 4px above the controls;
  - backdrop labels inside the live cell;
  - nothing over the `01 / 11` line;
  - one WebGL canvas on the page;
  - finger swipe, mouse drag, keys, dots, Next and Back to first;
  - reduced motion (jumps);
  - with `--disable-webgl` (stills everywhere, no canvas).
- [ ] **Step 3: Frame time**, main and the branch built and measured back to back with Agent 2's harness (3 runs, 1440x900 and 390x844@3). Expected: p95 and the worst frame no worse than main's on the same run; trace one project switch and count `Decode Image` events.
- [ ] **Step 3b: Settle the row height** (the user chose taller rows)
  - Screenshot the live row for all 11 projects at 1440x900 and 768x1024, starting from `ZIGZAG_CELL_ASPECT = '1 / 1'`.
  - Lower the height in steps (`16 / 15`, `16 / 14`, …) until any scene's figures, traces or labels start to clip. Keep the last value at which all of them show.
  - Labels must stay inside the cell and clear of the `01 / 11` line at that value (the Step 2 check).
  - Commit the value. Record screenshots of the live row at 1440 and 768, in dark and light, with `flow result --shot`, so the user sees them at Output.
- [ ] **Step 4: Record the flow output:**
  - after shots (`flow result --shot`, one per size and theme);
  - `flow change`;
  - `flow summary` with the commits;
  - `flow test-step` for the manual checks;
  - `flow self-check`.
- [ ] **Step 5: Record the pull request** — `flow pr projects-layout --head feat/projects-layout --base main --title "Show Featured Projects as a zigzag list on desktop and a swipe deck on phones" --body-file <file>` (repo template, no AI credit), then message QA naming the flow.
