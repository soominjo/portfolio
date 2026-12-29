# DESIGN.md — Genessis Contreras Portfolio

## Brand Personality

Dark, technical, cyberpunk-adjacent. The aesthetic is precision-engineered: deep space backgrounds, glowing accent colors, monospace labels paired against bold display type. Grid lines suggest systems architecture. Glow effects suggest active computation. Every detail signals a builder who cares about craft.

---

## Color Palette

### Dark Theme (default)

| Token | Value | Usage |
|---|---|---|
| `bg-base` | `#05070f` | Page background |
| `bg-surface` | `rgba(255,255,255,0.025)` | Card glass fill |
| `bg-overlay` | `#05070f` at 85–95% opacity | Navbar, mobile menu |
| `text-primary` | `#e2e8f0` (slate-200) | Body text |
| `text-muted` | `#94a3b8` (slate-400) | Secondary text, descriptions |
| `text-faint` | `#64748b` (slate-500) | Labels, placeholders |
| `accent-indigo` | `#6366f1` (indigo-500) | Primary CTA, glow source, grid lines |
| `accent-indigo-light` | `#818cf8` (indigo-400) | Display name glow |
| `accent-cyan` | `#22d3ee` (cyan-400) | Hover states, card borders, links |
| `accent-green` | `#4ade80` (green-400) | Available status, pulse dot |
| `border-default` | `rgba(99,102,241,0.18)` | Card glass borders |
| `border-hover` | `rgba(34,211,238,0.45)` | Card hover border |
| `border-nav` | `rgba(99,102,241,0.20)` | Navbar bottom border |

### Light Theme

| Token | Value | Usage |
|---|---|---|
| `bg-base` | `#f8fafc` (slate-50) | Page background |
| `text-primary` | `#0f172a` (slate-900) | Body text |

---

## Typography

### Font Stack

| Role | Font | Class |
|---|---|---|
| Display / Headings / Brand | **Syne** | `.font-display` |
| Body / UI | **DM Sans** | default `body` |
| Labels / Tags / Mono UI | **JetBrains Mono** | `.font-mono-label` |

### Scale

| Use | Tailwind | Notes |
|---|---|---|
| Hero heading | `text-6xl → text-8xl` | `font-display font-bold leading-none tracking-tight` |
| Section heading | `text-3xl–text-4xl` | `font-display font-bold` |
| Card title | `text-lg` | `font-display font-bold text-white` |
| Body | `text-base → text-lg` | `leading-relaxed text-slate-400` |
| Label / tag | `text-xs` | `font-mono-label tracking-widest uppercase` |
| Tech badge | `text-[10px]` | `font-mono-label` |
| Small body | `text-sm` | `leading-relaxed` |

---

## Effects & Utilities

### Grid Background
```css
.grid-bg {
  background-image:
    linear-gradient(rgba(99,102,241,0.07) 1px, transparent 1px),
    linear-gradient(90deg, rgba(99,102,241,0.07) 1px, transparent 1px);
  background-size: 60px 60px;
}
```

### Glow Text
```css
.glow-text   { text-shadow: 0 0 40px rgba(99,102,241,0.5), 0 0 80px rgba(99,102,241,0.25); }
.glow-cyan   { text-shadow: 0 0 20px rgba(34,211,238,0.6), 0 0 40px rgba(34,211,238,0.3); }
```

### Card Glass
```css
.card-glass {
  background: rgba(255,255,255,0.025);
  border: 1px solid rgba(99,102,241,0.18);
  transition: border-color 0.25s, box-shadow 0.25s, transform 0.25s;
}
.card-glass:hover {
  border-color: rgba(34,211,238,0.45);
  box-shadow: 0 0 30px rgba(34,211,238,0.07), 0 8px 32px rgba(0,0,0,0.3);
  transform: translateY(-3px);
}
```

### Button Glow
```css
.btn-glow {
  box-shadow: 0 0 20px rgba(99,102,241,0.35), 0 4px 15px rgba(99,102,241,0.25);
  transition: box-shadow 0.2s, background-color 0.2s, transform 0.15s;
}
.btn-glow:hover {
  box-shadow: 0 0 30px rgba(99,102,241,0.55), 0 4px 25px rgba(99,102,241,0.4);
  transform: translateY(-1px);
}
```

### Input Focus Glow
```css
.input-glow:focus {
  outline: none;
  border-color: rgba(99,102,241,0.7);
  box-shadow: 0 0 0 3px rgba(99,102,241,0.15), 0 0 20px rgba(99,102,241,0.1);
}
```

---

## Component Patterns

### Navbar (floating side nav)
Spacing is copied from Hamish Williams' portfolio (MIT).
- **Desktop (`desk`, meaning at least 48rem wide and 43rem tall):** a fixed 48px column (`w-12`), inset by the outer margin on top, left and bottom: 48px, or 64px above 1680px wide. It has no background and no border, so it floats over the page. The side nav needs about 43rem of height, so shorter screens get the phone menu, as on hamishw.com.
  - **Logo:** `GC.` in `font-display text-2xl font-bold`, padded 8px with 24px below (`p-2 pb-6`).
  - **Links:** directly under the logo, set vertically and reading bottom to top (`[writing-mode:vertical-lr] rotate-180`). They use DM Sans at 16px medium in normal case (`text-base font-medium`), with 16px padding each, in `text-slate-300/80` that turns white on hover or when current. They are Projects, Experience and Contact. About has no link since its bio moved into Contact, and `#experience` covers the timeline and the tech stack.
  - **Active bar:** a 4px cyan bar (`light:bg-cyan-600` for contrast on the light page) runs through the hovered, keyboard-focused or current link, inset 8px from both ends. It uses physical `top-2 bottom-2`, because Tailwind's `inset-y` is logical and runs sideways in vertical text, and it is centred with `left-1/2 -translate-x-1/2`.
  - **Current link:** follows the section crossing the middle of the viewport (`useActiveSection`, `aria-current="location"`), not the last click. Nothing is marked while the hero is in view.
  - **Bottom:** GitHub, LinkedIn and Resume, in 48px boxes with 8px padding and 20px icons.
- **Theme toggle:** fixed in the top-right corner, inset by the outer margin minus 6px (42px, or 58px above 1680px wide), in a 56px box. Its 38px icon morphs from a sun (light) to a moon (dark); see `.theme-icon__*` in `index.css`. It sits on a soft see-through disc (`bg-[#05070f]/55`, `light:bg-white/65`, `backdrop-blur-md`) so it stays readable when it floats over page content while scrolling.
- **Section clearance:** sections and the footer carry `.clear-side-nav` (8rem left padding under the same condition as `desk`), so content never sits under the floating nav.
- **Phones and short screens:** a fixed top bar (`h-16`) holds the logo, theme toggle and menu button. The menu slides down beneath it with large `font-display` links and the icon row.
  - It scrolls if it doesn't fit (`overflow-y-auto justify-center-safe`).
  - While it's open, the rest of the page is `inert` and doesn't scroll.
  - Escape closes it and returns focus to the menu button.
- **Focus:** every nav control shows a 2px cyan focus ring (`FOCUS_RING` in `navConfig.ts`).
- **Logo name:** the logo's accessible name starts with its visible "GC", so voice-control users can say what they see.

### Cards (`.card-glass`)
- `rounded-xl overflow-hidden`
- Image header: `h-44`, fallback uses gradient + `.grid-bg` + display initial
- Role label: `font-mono-label text-xs text-cyan-400/80 uppercase tracking-widest`
- Title: `font-display text-lg font-bold text-white`
- Description: `text-sm text-slate-400 leading-relaxed`
- Footer divider: `border-t border-white/6`
- Links: `font-mono-label text-xs`, live = `text-cyan-400`, source = `text-slate-500`

### Buttons

| Variant | Classes |
|---|---|
| Primary | `btn-glow px-7 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm` |
| Secondary | `px-7 py-3 rounded-lg border border-indigo-500/40 text-slate-300 hover:text-white hover:border-cyan-400/60 font-semibold text-sm transition-all` |
| Tertiary | `px-7 py-3 rounded-lg border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 font-semibold text-sm transition-all` |

### Status Badge
```tsx
<div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-green-500/30 bg-green-500/5">
  <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
  <span className="font-mono-label text-xs text-green-400 tracking-widest uppercase">
    Available for opportunities
  </span>
</div>
```

### Tech Badges
```tsx
<span className="font-mono-label px-2 py-0.5 rounded text-[10px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
  {tech}
</span>
```

### GitHub Activity (`src/components/github/`)
The year on GitHub, between the Experience timeline and the tech stack, inside `#experience`. It shows the year's total, the contribution graph, and three numbers: pull requests merged, active days and the longest streak.
- **Data:** the block draws `shared/data/githubActivitySnapshot.ts` at once, then swaps in the answer from `/api/github-activity` when it arrives and passes the same shape check (`isGitHubActivity()` in `shared/lib/githubCalendar.ts`). Any failure keeps the saved copy. `npm run github:snapshot` refreshes the saved copy. The pull request counts are kept by hand in `shared/data/githubProfile.ts`, because the site's token has no scopes and cannot count pull requests in private repositories. Their note carries the day they were counted ("191 on Flinki · as of Dec 24, 2026"), since the calendar beside them may be live.
- **Token:** the function and the snapshot script ask GitHub through one function, `requestCalendar()` in `shared/lib/githubCalendar.ts`, with `GITHUB_TOKEN`. It must be a classic personal access token (`ghp_…`) with no scopes, which reads only what a visitor to the profile sees. Any other kind is refused without being sent, a classic token that lists scopes is refused, and so is an answer that lists GraphQL errors or is for another account. The function then answers 502 and the page keeps the saved copy; the script stops and says why.
- **Layout:** from `lg`, the graph sits beside a 210px column of the three numbers, with Mon, Wed and Fri named at its left. Below `lg`, the numbers go three across under the graph and the weekday names are hidden. The graph is at most 920px wide (`max-w-230`).
- **Graph:** one column per week and seven slots per column, Sunday at the top. Each day goes on its own weekday's row, so a short first or last week leaves empty slots instead of shifting the squares. The columns share the width, so the squares shrink with the screen (about 13px on a desktop, 5px on a phone), with a gap of `clamp(1.5px, 0.28vw, 3px)` and `rounded-[22%]` corners. Month names sit over the first week that starts in each month. A first or last name with fewer than three columns of room is left out.
- **Shades** (`levelLooks.ts`), in the site's cyan and not GitHub's green:

  | Level | Dark theme | Light theme |
  |---|---|---|
  | 0, no contributions | `slate-400` at 22% | `#d5dbe6` |
  | 1 | `cyan-400` at 26% | `cyan-600` at 26% |
  | 2 | `cyan-400` at 50% | `cyan-600` at 50% |
  | 3 | `cyan-400` at 76% | `cyan-600` at 76% |
  | 4 | `cyan-400`, with a 6px cyan glow | `cyan-600`, no glow |

  The levels are GitHub's own quartiles, read from its API. The "Less … More" key under the graph uses the same five fills.
- **Type:** the total and the three numbers are Syne 800 (`font-extrabold`, `tracking-[-0.02em]`): 32px and 28px from `lg`, 28px and 22px below it. Labels are `font-mono-label` uppercase in the indigo label colour. Notes and the footnote are muted (`slate-400`, light theme `slate-600`).
- **Footnote:** it says what is counted and how fresh it is, for example "Public repositories only · As of Dec 24, 2026" for the saved copy, or "Includes private work · Refreshed from GitHub every few hours" for a live answer that counts private work.
- **Interaction:** hovering a day with a mouse, or tapping it on touch or pen, rings its square and names it in a tip above it ("5 contributions · Dec 24, 2026"). This follows the tech stack's rule: a finger's hover is ignored, and a second tap, a tap outside the graph, Escape, a window resize or a new calendar (the live answer replacing the saved copy) lets go of the day.
  - The day is found from where the pointer is, not from the element under it (`slotAt()` in `graphGeometry.ts`). A gap then counts as the square beside it, so a finger that lands between two 5px squares still names a day.
  - The tip slides sideways to stay 8px inside the screen. It is one box placed by its left edge: centring it with a sideways transform let the page scroll sideways on a phone.
- **Motion:** once the block scrolls into view, the numbers count up from zero over 1.3 s, starting 120 ms apart (`CountUp.tsx`), and the graph's columns fade in left to right, 12 ms apart. A live answer that arrives later counts on from the number on screen. Under reduced motion the final numbers and the whole graph show at once.
- **Accessibility:**
  - The graph is one `role="img"` whose label gives the total and the number of active days. The month names, weekday names, key and tip are `aria-hidden`.
  - Each number is read as its final value: the counting copy is `aria-hidden`, and an invisible copy of the final value holds the width so the words beside it do not move.
  - The days are not focusable, so a keyboard cannot reach the per-day tips. The label and the three numbers carry the summary.

### Tech Stack (`src/components/skills/`)
The "What I Work With" block in About. It has one row per category in `shared/data/skills.ts`.
- **Layout:** rows are split by hairlines (`border-white/[0.07]`, light theme `slate-200`). From `md`, the left third of each row holds the category glyph, name and skill count, and the right two thirds hold the skills. On phones the name and count share a line above the skills.
- **Logos:** each skill with a logo gets a 44px tile (`size-11 rounded-xl`) holding a 20px Simple Icons mark. The marks come from the `simple-icons` package (CC0), looked up by name with `getTechIcon()` in `src/lib/techIcons.ts`. Skills with no mark come after the logos as `font-mono-label text-xs` pills. Today those are Playwright, Zustand, Genkit, Google Stitch, and concepts such as "RAG Pipelines". Keep one tool per entry in the data, since one tile can show only one logo.
- **Brand colour:** each logo takes its brand hex through `readableOn()` (`src/lib/brandColor.ts`), so it reads at 3:1 or better on the tile in each theme:
  - Dark brand colours lighten on dark tiles, and pale ones deepen on light tiles.
  - Black and grey marks (Next.js, Vercel, GitHub) take the text colour instead.
  - The two results travel as `--mark-dark` and `--mark-light`, and `--mark` points at the current theme's.
- **Interaction:** hovering a skill with a mouse, or tapping it on touch or pen, makes it active:
  - The tile lifts, and its border, fill and glow tint to `--mark`.
  - A tooltip names the skill. It uses decoder text on a fast spring (`spring={{ stiffness: 600, damping: 50 }}`).
  - The rest of that row dims to 40%.
  - A 90 ms grace period stops the row flashing while the pointer crosses the gaps between tiles. Escape, or a tap outside the skills, clears it.
  - The tooltip slides sideways to stay 8px inside the screen, while its pointer stays on the logo.
- **Logos / Text toggle:** a segmented control of `aria-pressed` buttons with a sliding `layoutId` thumb. Text view shows every skill as a pill, with a dot in its logo colour (or the cyan accent when it has no logo), and replays the staggered entrance.
- **Motion:** rows fade up on scroll using the core easing, and skills pop in on a spring 35 ms apart. The block sits inside `MotionConfig reducedMotion="user"`, so reduced motion keeps the fades, drops the movement, and shows tooltip names without the scramble.
- **Accessibility:**
  - Each category is an `h4` that labels its `ul`. The `ul` carries `role="list"`, because Safari drops list semantics under `list-style: none`.
  - Every logo tile carries its name in `sr-only` text, so the tooltip is `aria-hidden`.
  - Keyboard users can't hover, so the hint points them to the Text view.

### Projects Showcase (`src/components/projects/`)
The Projects section shows every project as a zigzag list on desktop and tablet, and as a one-screen swipe deck on phones. `ProjectShowcase` renders one of the two, never both hidden by CSS: two would double the DOM, make screen readers read each project twice and need two 3D stages.
- **Breakpoints:**
  - **Under 720px wide** (`ZIGZAG_QUERY`, the `tab:` variant, `--breakpoint-tab: 45rem`): the swipe deck. Phones are at most about 430px wide upright, and foldables' inner screens read better one project at a time.
  - **From 720px:** the zigzag list. The iPad mini held upright (744px) gets the tablet arrangement instead of a stretched phone deck, and phones held sideways (740 to 932px wide, 340 to 430px tall) suit rows that have no fixed height.
  - **From 1024px** (`lg`, `DESKTOP_ROWS_QUERY`): the zigzag puts text and devices side by side. Below it, each row stacks.
  - Crossing 720px keeps the project you were on (the new layout starts at it), and an open View more dialog stays open. Narrowing past it while the list is on screen brings the deck into view: the deck is far shorter than the list, so the page would otherwise land below it.
- **Order:** `SHOWCASE_ORDER`, a list of ids in `shared/data/showcase.ts`; `orderForShowcase()` sorts by it, and a project the list leaves out goes last. Entries in `shared/data/projects.ts` are never moved for this; their `order` and `category` serve the résumé and the chat. `projectData.test.ts` fails if a featured project is missing from the list, listed twice, or an id names no project.
- **Short names:** `NEXT_LABELS` in the same file (Commission → `CMS`, Leads → `LMS`, Talent Management → `TMS`, Flux Fitness Tracker → `Flux`). Only the Next pill uses them, and its accessible name adds the full title ("Next: CMS, Commission Monitoring System"). A featured title over 18 characters without a short name fails `projectData.test.ts`.
- **Finishes follow the position:** `finishAt(position)` gives silver, black, white, silver, … down the order, so neighbours never share a finish. Pairs stay per project, and `projectData.test.ts` checks that no two neighbours in the order share a pair.
- **Panel** (`ProjectPanel`), top to bottom:
  - an index line (`01 / 11`) after a gradient bar; on phone slides it adds the category (`03 / 11 · QA Engineering`). It keeps to one line: its words never wrap, and only the bar shrinks.
  - a `font-mono-label` meta line: who it was built for (`Internal System`, `External Project`, `Personal Project`, `Client Project` or `Capstone Project`), then the role, e.g. `External Project · Full-Stack Developer`. On phone slides it is 10.5px, and its letter spacing tightens under 380px wide and again under 360px, so the longest one stays on one line at 320px. Held sideways it is 10px, with no letter spacing under 600px wide, so it stays on one line in a 240px column.
  - the title in Syne; `titleSizeClass` steps long names down, with smaller sizes on phone slides and again on screens 700px tall or less. On an upright phone slide a one-word name is 42px (36px on screens 700px tall or less), 36px under 340px wide and 32px under 300px, since its column is the width less 48px. In the tablet layout a one-word name is 40px until 864px wide, since the side nav that arrives at 768px leaves its column 288px wide. On a phone held sideways (`slide-wide`) it is 32px under 600px wide, where its column is 240 to 260px, and a three-word name is 22px there, so "Talent Management" shares a line. It never breaks inside a word.
  - a one-line tagline
  - the stack: up to six 40px logo tiles for engineering (five on phone slides; marks via `getTechIcon()` and `readableOn()`, as in Tech Stack) or up to four chips for QA. The overflow becomes "+N more", and the hidden names stay in `sr-only` text. Logo tiles take Tech Stack's interaction (`useActiveSkill`, `SkillTooltip`): hover, or tap on touch, lifts the tile, tints it to `--mark`, fades the stack's other logos and names it in the decoder tooltip. "+N more" behaves like a Tech Stack text pill (cyan accent) and lists the hidden names in the same tooltip. A slide leaving the screen clears its highlight.
  - a primary "View more →" button, plus an outlined "Visit site ↗" link (new tab) when the project has a public `liveUrl`

  QA taglines describe the product, not the testing ("A mythology magazine…"), since the meta line already says QA Engineer.

  Layouts: `row` beside the devices, `wide` under them in two columns (index, meta, title and tagline left; stack and buttons right), `slide` on the phone deck.
- **Zigzag list** (`ZigzagList`): one `<ol>` ("Projects") of rows, each an `<article>` labelled by its title (row ids `project-row-<id>`). No Engineering/QA headings, since the order mixes the two.
  - **Desktop (1024px and wider):** text and devices side by side, `5fr / 7fr`, 56px apart, in a column up to 1240px wide. Even positions put the text on the left, odd ones on the right.
  - **Tablet (720 to 1023px):** the devices first at 90% of the width, aligned left and right in turn, then the panel in its `wide` layout. A hairline separates rows.
  - **Device cell:** shaped by `ZIGZAG_CELL_ASPECT`, the one value to tune: tall enough that each backdrop scene's figures, traces and labels show, and no taller.
  - **Mirroring:** rows with the devices on the left (odd positions) mirror the pair, so the companion stands on the outer edge. A mirrored pair swaps sides and turns the other way; its screens are not flipped.
  - **Fade:** rows fade up the first time they enter view (opacity and a 28px rise over 0.7s on the site's easing).
  - **The active row** is the one crossing the middle of the viewport (`useActiveRow`, the midline the nav uses). There is none until a row crosses, so a page opened partway down never shows the first project's stage first.
- **Swipe deck** (`SwipeDeck`, `useDeckScroll`): after the section header, a stage one screen tall (`100svh`, the top bar inside it). Nothing pins; the page scrolls on past it.
  - **Slides:** one project per screen width in a horizontal scroll-snap track (`x mandatory`, `scroll-snap-stop: always`). Each slide has a media box and a text block.
  - **Media box:** 16px from each side, rounded, with the project's still on a static glow in its backdrop colours. Height `clamp(152px, 100svh - 508px, 332px)`, and `100svh - 483px` on screens 700px tall or less. Where a slide's text needs more room, the box gives way first, as far as the text needs (never under 48px, which only enlarged text reaches); the text block never shrinks.
  - **Bottom strip:** the bottom 102px of the stage, left of a 104px column kept for the chat orb. A row with a quiet Previous button (44px, outlined, muted icon; disabled on the first project) and the dots, then the Next pill (48px tall, the strip's full width). Held sideways (`SHORT_WIDE_QUERY`) all three share one row, 58px from the bottom, and the pill takes what the row leaves. No slide content reaches it: a slide keeps 106px at the bottom (62px sideways), 4px above the strip.
  - **Next pill** (`NextProjectButton`): cyan in dark (`#22d3ee`, text `#04121a`), teal in light (`#0e7490`, white text). It shows a thumbnail of the next project's desktop screenshot (46 × 36, 40 × 36 under 380px), `NEXT` in small mono capitals, then the next project's name (its short name where it has one). On the last project it reads `BACK TO FIRST Flinki` with a loop icon and goes back to 01. The preview fades in when the project changes.
  - **Dots** (`DeckDots`): one per project, the current one an 18px pill. Past `#6366f1`, upcoming `#64748b`, current `#22d3ee` (dark) or `#0891b2` (light), all at 3:1 or better. They are a pointer shortcut, `aria-hidden` and out of the tab order; Previous and Next do the same job for keyboards and screen readers.
  - **Moving:** finger swipe (native scrolling), mouse drag (by hand, then it snaps), ← and → on the focused deck, Previous, Next and the dots. Moves glide. A finger or mouse button held still mid-swipe is not the end of the move: the deck settles only once it lets go.
  - **Screen readers and keyboards:** every slide stays in the accessibility tree, as a group labelled "3 of 11: CADpractice" inside a region labelled "Featured projects". Focus that lands in another slide brings it into view at once. Tab reaches only the slide on screen: the other slides' View more and Visit site are out of the tab order (`tabbable`), and so are their text blocks (`tabIndex={-1}`), since Chromium makes a scrolling box with nothing focusable inside a Tab stop of its own. Tab after a move never jumps to another slide.
  - **Focus ring:** 2px, `#f8fafc` on dark and `#0f172a` on light, on Previous, Next and the deck.
  - **Logos:** 38px tiles (36px on screens 700px tall or less), five before "+N more", four under 360px wide (`NARROW_QUERY`), so the stack keeps to one row.
  - **Short screens**, each step only where the one before isn't enough:
    1. 700px tall or less: smaller type and spacing, and QA chips show two, then "+N more" (`SHORT_SCREEN_QUERY`), because four chips take two rows.
    2. Under 640px tall (`VERY_SHORT_QUERY`; an iPhone SE in Safari is about 548px), which takes in every phone held sideways: the stack is left out (`withStack`), since it would be cut off or push the buttons out of view. View more still lists it. Under 360px wide, View more's padding and the gap between the buttons shrink, so both stay on one row.
    3. Under 520px tall and at least 560px wide (`SHORT_WIDE_QUERY`, small phones held sideways): the media box hides, the controls share one row, and the text takes two columns in the slide's type (`slide-wide`), with the buttons at the top of the right one, held there while the text scrolls (`sticky`). The space above the text is 8px on screens 400px tall or less, and the tagline drops its bottom margin where it ends a column. Where the left column is taller than the text block, it fades out over its bottom 20px while more of it is below (`.deck-text` in `index.css`, a scroll-driven animation; browsers without one keep the fade on), so no line is cut off at the edge.
    4. Under 520px tall and narrower: the media box hides.
    5. Anything that still doesn't fit: the text block scrolls inside its slide, above the strip, and the buttons stay whole and in view. Upright, their row sticks to the bottom of the text block on the section's colour, and the text fades out under it over 20px; sideways, their column sticks to the top. Either way they stay after the text in the page, so Tab order, focus and what a screen reader hears don't change. With the box showing (520px tall and up) every slide fits at default type from 280px wide, so the text scrolls there only for large text or zoom.
       Measured limits (every height from 260 to 1000px at 20 widths from 280 to 719, and QA's height sweep at 17 of them, all 11 slides, each slide at its start):
       - Upright split-screen windows (box hidden): the text scrolls up to 395px tall at 320 to 430 wide (397 at 320), 385 at 480, 371 at 520 and 540, and 465 at 280. Scrolled to its start, its lower lines sit under the sticky buttons until scrolled up: lines of text up to 380px tall at 340 to 430 wide (381 at 320, 369 at 480, 356 at 540, 450 at 280), the tagline's first line up to 358 (360 at 320, 347 at 480 and 540, 427 at 280), and part of the title up to 331 (332 at 320, 322 at 480 and 540, 401 at 280). Up to 290px tall (277 at 480 and 540, 330 at 280) the title also runs past the bottom of the text block.
       - Held sideways: the text fits whole from 319px tall at 560 and 568 wide and from 300px at 600 to 719, so 568x320 and 640x300 fit. Below that the rest of the text sits in the fade, reachable by scrolling, and the title stays whole. Up to 269px tall at 568 wide (slides 4, 6, 8 and 9) and up to 273 at 600 to 719 (every slide at 600, all but slide 8 from 640), the tagline's first line starts below the text block too; at 260 to 265px tall (260 and 261 at 560 and 568) the end of a two-line title reaches the top of the fade.
       - 280 wide under 280px tall (a folded Galaxy Fold in split screen): the buttons take two rows, taller than the text block, and are cut.
- **Live stage** (`LiveStage`): one aria-hidden, click-through layer holds the animated backdrop and the lazy 3D `DeviceStage`, laid over the active project's device cell. Every other cell shows its still. One WebGL context and one pair of backdrop canvases, whatever the number of projects.
  - In the zigzag it sits over the active row's cell. When the row changes it hides at once, moves and switches the slide (the pairs swap in place). Nobody sees the switch, so it is instant (`instant`): no finish tween, screen cross-fade or backdrop fade. It fades back in once the cell is still and the 3D stage has the new project's screens on (`onReady`), never with the last project's screens or a fade half done.
  - Before any row is active it takes the first cell's size (`standby`; every zigzag cell is the same size), parked far above the page. The 3D canvas is sized and drawn on load, so the first row doesn't pay for it mid-scroll, and the intro still waits for that row.
  - In the deck it sits over the media box of the slide at rest, and hides while the track scrolls or a finger holds it, so the stills move with the finger. It comes back on the same terms as in the zigzag.
  - It measures the cell against its container (`placeOver`, re-measured on resize of either) and stays hidden until the box it has belongs to the current cell. While it moves it keeps its last box's size, so the canvas isn't resized on every switch. `DeviceStage` resizes to its container.
  - Once the first pair is in the scene, `DeviceStage` compiles every device's shaders in the background (`warm`, three's `compileAsync`), so no first frame waits for them.
  - The backdrop draws only inside the live cell, clipped to its rounded box, so its labels never reach the text or the `01 / 11` line.
  - Its canvas reaches 24px past that box on every side (`bleed`), drawing the box's own picture (`bleedLayout`; the glows are sized from `pictureBox`, not the larger canvas), so it never shares the 3D canvas's exact box. A 2D canvas repainting every frame right under the WebGL canvas, box for box, made Edge's GPU process reset itself in about a third of phone runs: a 200–300ms freeze, and every 3D view blanked.
- **Devices:** each project stands on one pair of devices, set by `devices`: `laptop+phone`, `laptop+tablet`, `pc+phone` or `tablet+phone` (main device first). All four are modelled in code with three.js (`src/components/three/devices/`, lazy-loaded inside `DecorativeBoundary`) and share one set of materials:
  - **Laptop** and **phone:** an aluminium laptop with keys and a trackpad, and a modern phone with a camera island.
  - **Tablet:** a 4:3 tablet held sideways on a desk stand, tipped back like the laptop's lid.
  - **PC:** an all-in-one desktop with a chin in the finish colour, a bent-plate stand and a slim keyboard. Its screen is the laptop's 16:10.
  - **Framing:** every pair is placed (`pairLayout.ts`, `layoutFor` for the mirrored side) to fill the same composition box (`framing.ts`), so the camera and the backdrops never move between projects. `pairLayout.test.ts` checks each pair fits, fills and centres like the laptop and phone, at canvas shapes from 0.6 to 2.5.
  - **Screens:**
    - The laptop and PC show `imageUrl`, cover-cropped to 16:10. `screenFocusX` (0–1, default 0.5) picks which side of a wider shot to keep.
    - The tablet shows `tabletImageUrl`, or else a 4:3 crop of `imageUrl` around the same focus. The crop is final for Commission, Leads and TMS, which have no live site.
    - The phone shows `mobileImageUrl`, or a generated placeholder (the project's initial on the site gradient) until one exists.
    - Screenshots cross-fade over 350 ms. A device that comes back shows its new screen at once.
  - **Finishes:** `silver`, `black` or `white`, from the position (above), tweening when the live stage switches projects.
  - **Motion:** the lid swings open and the companion device springs up the first time the stage is in view, and the devices lean toward the cursor. Switching projects adds no motion of its own: the new pair stands in place at once, the laptop slides when its spot moves, and the finish tweens.
- **Stills:** a transparent WebP of each project on its pair, in `public/projects/devices/<id>.webp` (`devicesImageUrl`), plus `<id>-mirrored.webp` for the mirrored zigzag rows. Every cell shows one; they load lazily, decode asynchronously and carry their size, so nothing shifts. A project without a still shows its desktop screenshot alone. They are rendered from the real 3D scene at 1380 × 900, the composition's shape, with each project's finish for its position, and sit on either theme.
  - Run `npm run stills` in `portfolio/`. It serves the dev-only `stills.html` with Vite and saves what that page draws in headless Edge on the GPU.
  - `npm run stills -- <id>` renders only that project's two stills (several ids may follow), for a project added at the end of the order. An id that is not a featured project stops the run before anything is drawn.
  - It needs:
    - Node 22.18 or later, because it runs TypeScript directly.
    - Edge or Chrome on a machine with a GPU. Set `BROWSER_PATH` to use another Chromium browser.
    - The network, for the site's fonts.
  - It stops without writing a still if a screenshot fails to load or the fonts don't, so a placeholder never ships by mistake.
  - Re-run it, then commit the files, whenever anything a still shows changes:
    - a project's screenshots or pair
    - the showcase order, since finishes follow the position
    - the device models or their spots (`pairLayout.ts`)
    - the framing or camera
    - the lights, or the finish colours
  - Nothing detects a stale still. `projectData.test.ts` only fails when a still is missing.
- **Background:** each project has its own faint animated scene behind the devices (`backdrops/`), in colours taken from its screenshot. Scenes and palettes live in `backdrops/projectBackdrops.ts`:

  | Project | Scene |
  |---|---|
  | Flinki | pose-tracking skeletons |
  | Commission Monitoring | a ledger with a rising chart |
  | unwnd.cafe | steam over warm light |
  | Leads | a map with listing pins |
  | Maneho.ai | an OCR scan of a ticket |
  | Flux | a heart monitor |
  | CADpractice | a blueprint |
  | Switchboard | circuit traces with pulses |
  | Talent Management | skill hexagons |
  | Mythica | constellations |
  | Reviva | an aurora |

  Projects added since reuse a scene in their own colours, never the scene of the row before or after: JungFPS the circuit traces, Carmel Coffee POS the steam, Dental Ioúlios the aurora, BrighterMind the constellations.

  - **Placement:** scenes draw on a 1440 × 900 virtual stage, centred on the live cell and sized to match the 3D framing.
  - **Fade:** solid to 15% of the distance to the farthest corner, gone by 65%. Below 1024px it also fades out across the bottom edge of the cell, where the text starts.
  - **Switching:** the scene cross-fades over 700 ms between projects.
  - **Cost:** two stacked 2D canvases, lazy-loaded inside `DecorativeBoundary`, drawing at most 30 frames a second. Parts that don't move are cached, and the scene pauses while off screen.
  - **Static glow** (`cellGlowStyle`): every cell has a soft radial glow in its palette's colours under the still, and the live scene draws over it. Projects without a scene, and browsers without a 2D canvas, keep just the glow.
- **View more:** a native `<dialog>` with the full description, the whole stack as tech badges, and the screenshots. It has no demo links.
- **Reduced motion:** rows appear without the fade, deck moves jump instead of gliding, and the Next preview swaps at once. The 3D stage has no intro and no lean, and changes screens and finishes instantly. The backdrop shows each scene as a still, finished frame and switches without the cross-fade.
- **No WebGL:** the live stage draws nothing, not even its backdrop (`DeviceStage` reports `onUnavailable`), and every cell keeps its still, the same as the cells around it.
- **Screenshots:** WebP files in `public/projects/`, with desktop shots 1440px wide. A 16:10 capture (for example 1440×900) fills the laptop and PC screens without any crop.
  - **Phone shots** (`<id>-mobile.webp`) are 351×752, the phone screen's shape. They start with a 54px status-bar band in the colour of the page's top edge, then show the top of the page in a 390×784 viewport (an 844-tall phone minus its status bar), scaled down. The 3D phone's camera pill covers rows 17–45 of the top centre, so nothing but the band may sit there.
  - **Tablet shots** (`<id>-tablet.webp`) are 1440×1080, 4:3 in landscape: a 1080×810 tablet viewport at 4/3.
  - After changing any of them, check `screenFocusX` against the new shot, then re-run `npm run stills`.

### Chatbot (orb + holo terminal)
The AI chat is a living orb in the bottom-right corner that opens a HUD-style terminal. The parts live in `src/components/chat/`, the orb's scene in `src/components/three/chatOrbScene.ts`, and `Chatbot.tsx` wires them together.
- **Orb (the button):** the noise shader and indigo → cyan palette of Hamish Williams' displacement sphere (`sphereShader.ts`) at 0.55 of its full displacement, so it reads as a soft blob at 64px (72px from `sm`). It breathes, spins slowly, leans toward a pointer within 400px and grows on hover, with a breathing indigo halo behind it.
  - It's lazy-loaded inside `DecorativeBoundary`. A CSS gradient orb holds its place until the first frame, and for good without WebGL.
  - While the chat is open, the orb shrinks away and a cyan-ringed × takes its place. The orb pauses then, and while the tab is hidden.
- **Terminal:** 350×476 from `sm`, the screen width minus 16px gutters on phones. Its height is capped at `calc(100dvh - 13rem)` so it clears the top bar.
  - It swings open on its right-edge hinge from -96° and lands at rest (rotateY -24°, rotateX 2°), angled toward the page. It turns to -9° on hover and faces the visitor (0°) once they type, press inside or tab in.
  - The focus the terminal places in the input on opening doesn't count as engaging, and engaging beats hover.
  - Touch, narrow screens and reduced motion always face straight on. framer-motion drives the angles; the `.chat-*` rules in `index.css` are the look: glass, corner brackets, scanlines, caret and keycaps.
- **Header and status:** `> ask_genessis` with a blinking caret. The status reads ONLINE (green), INPUT (cyan) while typing, or PROCESSING (indigo) while waiting.
- **Messages:** `GENS.AI ›` replies sit on a cyan rule, and `YOU ›` lines sit in an indigo box.
  - Replies decode in with the hero's code glyphs, behind a 10-character frontier, in at most 2s. The final Markdown layout is reserved from the first frame, and screen readers get the real text once.
- **Keys:** three suggested questions ("What does Gens build?", "AI experience?", "Open to work?") are 3D keycaps that press down. Each disappears once asked, and they lock while waiting. Send is a `⏎ Enter` keycap.
- **Focus:** the input gets focus 150ms after opening, unless the chat is already closing. Escape and [×] close it and return focus to the orb.
- **Reduced motion:** a still orb, a fade instead of the swing, no scan band or caret blink, and replies appear at once.

### Rocket Cursor (`src/components/cursor/`)
The site cursor is a small rocket pointing up-left. Its nose is the click point.
- **Cursor image:** a real CSS cursor, not a drawn element, so it never lags and still shows over the project dialog in the top layer. The rules sit at the end of `index.css` and apply once `RocketCursor` puts `.rocket-cursor` on `<html>`. The portfolio page has it and `/resume` doesn't.
  - The art is 32px (`assets/cursors/rocket.svg`), shipped as 1x and 2x PNGs through `image-set()` with a plain `url()` fallback. The nose (6, 6) is the hotspot. Cursors stay at 32px or below, because browsers drop larger ones near their own UI.
  - Links, buttons, labels and `.cursor-pointer` show `rocket-lit`, the same rocket with a cyan flame. Text fields keep the I-beam, and disabled controls keep their own cursor.
  - It applies to mouse and trackpad only (`(hover: hover) and (pointer: fine)`). Touch is untouched, and Windows high-contrast mode (`forced-colors: active`) keeps the system cursors.
- **Exhaust:** a click-through, full-window canvas (`z-100`, `aria-hidden`) draws puffs from the nozzle, 16px right and below the nose.
  - Puffs cool from white-hot through cyan to indigo and fade within about half a second. On the light page they are deeper cyan and indigo with normal blending, since additive glow would vanish.
  - The engine burns denser over links and buttons, and a click fires a boost.
  - There's no exhaust over text fields, over the page scrollbars, or inside the open project dialog, which sits above the canvas.
  - The canvas is sized to its own box, so a classic scrollbar doesn't stretch it.
  - It's hidden and asks for no frames while there are no puffs.
  - The lit rocket image is fetched up front, so the first hover over a link doesn't flash the system hand.
- **Reduced motion:** the rocket stays but there is no exhaust.
- **Keeping CSS and code in step:** `cursorRules.ts` mirrors the selectors and media query from `index.css`, and `cursorRules.test.ts` fails if they drift.
- **Editing the art:** re-export both PNGs from the SVG after editing it. Vite keeps the PNGs out of the stylesheet (`assetsInlineLimit` in `vite.config.ts`), so they never block first paint.

### Contact (`sections/Contact.tsx`, `src/components/contact/`)
The homepage ends on a personal "Hi there" block, laid out like the profile section on hamishw.com. Its button opens the form on a page of its own, `/contact`.

**The Contact block (`#contact`)**
- **Layout:** two columns from `lg` (`1fr` and 46%, a 48px gap, up to 1096px wide). On phones they stack.
- **Left column, top to bottom:**
  - the `// get.in.touch` label
  - "Hi there" in Syne, decoding in once it scrolls into view
  - the bio, moved from About, with Hytel and Flinki as external links through `ExternalBioLink`
  - "Send me a message", in cyan with the send icon. It's a real link to `/contact`. A plain left click switches pages in-app; any other click is left to the browser.
- **Right column (`HoloPortrait`)**, starting 128px lower on desktop, top to bottom:
  - a gradient bar and `profile.webp`
  - the cut-out portrait in the chat terminal's glass frame (corner brackets and scanlines), with a `~ genessis/profile.webp` head row and a green `AVAILABLE` status
  - behind the photo, a masked cyan grid and an indigo glow
  - `GENESSIS S. CONTRERAS` and `CAVITE · PH` beneath the frame
- **Photo crop:** the image is drawn 118% tall from 6% down, a head-and-shoulders crop. That keeps the photo's bottom out of the frame; the source has a small watermark on the jacket pocket, which must never show.
- **Motion:** both columns fade up once on scroll, using the core easing, with the photo 0.1s after the bio. Reduced motion keeps only the fades.

**The form page (`/contact`, `ContactPage`)**
- **Chrome:** nothing from the homepage. Just the `GC.` logo and "← Back to portfolio" (both go back) and the theme toggle, over the page colour and the 60px grid.
- **Arriving:** scrolls to the top, focuses the `h1` "Send me a message", and sets the tab title to "Contact — Genessis Contreras". The old title comes back on leaving.

**The terminal form (`TerminalForm`, `PromptRow`)**
It's a sibling of the chat's holo terminal, built from its `.chat-*` classes.
- **Head row:** `> new_message` with a blinking caret, then a status:
  - `ONLINE` (green)
  - `INPUT` (cyan) while a field has focus
  - `SENDING` (indigo, blinking) while a send is in flight
- **Rows:** `name ›`, `email ›` and `message ›` (four rows tall). Each row is a label, and the focused one gets a cyan left bar and a faint wash.
  - The chevron is CSS content with empty alt text, so labels and accessible names are just the key.
  - Below 401px wide, each key sits above its field.
- **Sending:** press the `⏎ Send message` keycap, or Ctrl+Enter / ⌘+Enter from any field. A plain Enter in the message adds a new line.
  - While sending, the keycap reads `SENDING…` and is `aria-disabled` but still focusable.
  - A hidden `role="status"` line announces the send.
- **Checks:** zod mirrors `/api/contact` (`contactSchema.ts`).
  - Field errors are red `✗` lines under their rows, linked by `aria-describedby` and set as `role="alert"`.
  - A failed send shows `✗` with the server's message, or a fallback, and keeps what the visitor typed.
  - A lock in `useContactSubmit` stops a second send. It releases on an error and stays on after a success.
- **Sent:** the rows become a log that takes focus, with `↺ New message` and `← Portfolio` keycaps below it. The log reads:
  - `> sending message… done`
  - `✓ delivered`
  - `> I'll reply within 24 hours.`
- **No confirmation-email promise:** the visitor auto-reply in `api/contact.ts` still sends from Resend's test sender, which only reaches the account owner.
- **Confetti:** bursts from the keycap, except under reduced motion.

**Page switching (`hooks/useRoute.ts`)**
- **A real address:** `/contact` works on refresh and from shared links, through Vercel's catch-all rewrite.
- **No reload:** the button switches pages with `history.pushState`, cross-faded by a view transition when motion is allowed.
- **The homepage while `/contact` shows:** it stays mounted, but `hidden` and `inert`. Being `display: none` pauses the 3D scenes.
  - The chat orb pauses through `Chatbot`'s `pageHidden`, and an open chat survives the trip.
  - A direct visit to `/contact` doesn't load the homepage until the visitor goes there.
- **Coming back:** the browser's Back, "← Back to portfolio", the logo and `← Portfolio` all return to where the visitor left the homepage. After a direct visit, they go to the Contact block. Focus lands on "Send me a message".

### Gradient Blobs (decorative)
```tsx
// Primary blob — indigo
<div style={{ background: 'radial-gradient(ellipse, rgba(99,102,241,0.12) 0%, transparent 70%)' }} />
// Secondary blob — cyan
<div style={{ background: 'radial-gradient(ellipse, rgba(34,211,238,0.07) 0%, transparent 70%)' }} />
```

---

## Motion / Animation

**Library:** Framer Motion

### Core Easing
`[0.22, 1, 0.36, 1]` — custom spring-out, used everywhere for entrance animations.

### Fade-Up Entrance
```tsx
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: (delay: number) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] },
  }),
}
// usage: custom={0.1} variants={fadeUp} initial="hidden" animate="visible"
```

### Stagger Pattern
Each child increments `delay` by `0.1` (0, 0.1, 0.2, 0.3...).

### Scroll-Triggered (cards, sections)
```tsx
initial={{ opacity: 0, y: 32 }}
whileInView={{ opacity: 1, y: 0 }}
viewport={{ once: true, margin: '-60px' }}
transition={{ duration: 0.5, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
```

### Mobile Menu
```tsx
initial={{ opacity: 0, height: 0 }}
animate={{ opacity: 1, height: 'auto' }}
exit={{ opacity: 0, height: 0 }}
```

### Decoder Text (hero name)
```tsx
<DecoderText text="Genessis" delayMs={300} />
```
- Scrambles through code characters (brackets, operators and hex digits, in JetBrains Mono at 80% opacity) and resolves left to right on a framer-motion spring (`stiffness: 8, damping: 5`). Monospace glyphs are about as wide as the display letters, so the scramble stays close to the final width.
- An invisible copy of the final text reserves its width, and the scramble is anchored at the start, so settled letters stay in place while glyphs swap.
- Reduced motion: the final text appears immediately.

### Rotating Words (hero role line)
```tsx
<RotatingWords words={['Full Stack Developer', 'QA Engineer', 'AI Engineer', 'Software Engineer']} />
```
- Shows the next word every 5 s (`intervalMs`). Each word is revealed by a cyan block wipe (`bg-cyan-400`, light theme `bg-cyan-600`) lasting 1.5 s after a 0.6 s delay, on the core easing.
- Screen readers hear the whole list once ("A, B, C, and D"), not a new word every few seconds.
- Reduced motion: first word only, with no rotation and no wipe.

### Particles (hero background)
- React Bits' Particles, a self-contained WebGL2 particle field, lazy-loaded in its own chunk (`React.lazy`) inside `DecorativeBoundary`, so it never delays first paint and a failure only removes it.
- 200 glowing, twinkling dots in the site palette (`#818cf8`, `#22d3ee`, `#6366f1`). Faint lines join dots that sit within 110 px of each other at a similar depth. Everything draws see-through over the grid and the gradient blobs. On the light theme the dots turn ink-tinted, with less glow and no colour shimmer.
- The dots fly in from the distance over about 1.8 s, then bob gently while the cloud turns slowly. The field shifts slightly against the cursor (parallax), and a click inside the hero sends out a ripple that pushes the dots outward and briefly brightens them.
- It pauses while off-screen or in a hidden tab. Reduced motion shows a still field with no intro, bobbing, parallax or ripple.

Adapted from React Bits (MIT + Commons Clause). See `portfolio/THIRD_PARTY_NOTICES.md`.

---

## Layout

- Max content width: `max-w-6xl` (navbar, sections), `max-w-4xl` (hero text)
- Section padding: `px-6 py-24` (desktop), `px-4` (mobile)
- Grid: 3-column cards (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`)
- Scroll behavior: `scroll-smooth` on `html`
- `min-h-screen` for hero section
- Don't combine `desk:` and `lg:` on the same property. Tailwind emits custom variants after the breakpoint variants, so `desk:` always wins.
- Hero: two lines only, left-aligned inside a centred column using hamishw.com's intro widths (780px, 920px above 1680px, 1024px above 2080px). The block is vertically centred and nudged up: 8vh on phones, 24px on desktop. On desktop, equal `desk:px-32` side padding keeps the column clear of the side nav and truly centred. Line one is the name on one line, as decoder text. It's white plus a glowing `text-indigo-400` surname in dark, and slate-900 plus `light:text-indigo-600` in light, which keeps the surname above 3:1 contrast. Line two is the rotating role. Under reduced motion the entrance is a plain fade (no slide). There is no scroll-down hint. A bottom gradient melts the particle field into the page colour. The portrait is paused for now; the cut-out photo is kept in `src/assets/portrait*.webp` for later.

---

## Tone & Voice

- Heading labels: ALL CAPS, letter-spaced monospace
- Copy: direct, technical, confident ("I build…", "combining clean frontend engineering with…")
- No buzzword overload; specificity preferred ("RAG pipelines, LLM integrations" over "AI solutions")
- Punctuation in brand logo: `GC.` — the period is accented cyan with glow
