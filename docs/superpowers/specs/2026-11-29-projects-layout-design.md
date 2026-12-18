# Featured Projects layout: design

Date: 2026-11-29. Flow `projects-layout` (build), Agent 3. Status: written for review; the build waits for `device-pairs` to merge.

The user chose both halves of this design by trying live mockups:
- **Desktop and tablet:** layout A, the zigzag list (flow `projects-layout-options`, Agent 1). Reference: `C:\portfolio\.superpowers\brainstorm\projects-layout-options\a-zigzag.html` and its `shots/a-*.png`.
- **Phones:** M2, the swipe deck, with the labelled Next pill and its preview, the new order from 01 and short names on the pill (flow `projects-mobile-options`, approved 2026-11-29). Reference: `C:\portfolio\.superpowers\brainstorm\projects-mobile-options\m2-swipe-deck.html?next=1&preview=1` and its `shots/order-*.png`.

Background: the outside agent's redesign plan (`2026-11-27-projects-redesign-plan.md` in the dashboard's outside-agent log) and Agent 2's `docs/superpowers/specs/2026-11-27-device-pairs-design.md` on `feat/device-pairs`.

## Intent

Today the section is a pinned scroll: one project at a time on a sticky stage, about 8 screens of scrolling for 11 projects, with phone and tablet problems (below). The user wants every project visible on desktop and tablet as a zigzag list, and a one-screen swipe deck on phones, in a new order, with the device pairs from `device-pairs`.

## Goals, non-goals, anti-goals

- **Goals:**
  - Layout A on desktop and tablet; M2 (with the Next preview) on phones.
  - The new order, 01 to 11: Flinki, Switchboard, CADpractice, Commission Monitoring System, unwnd.cafe, Leads Management System, Maneho.ai, Flux, Talent Management System, Mythica, Reviva.
  - Short names CMS, LMS, TMS and Flux, shown only on the Next button; screen readers hear the full name too.
  - Device finishes that cycle silver, black, white by position, so neighbours never share one; neighbours never share a device pair either.
  - One 3D stage at a time, for the project on screen; stills everywhere else.
  - Fix today's problems:
    - at 360x740 the progress bar and the chat orb sit on View more and Visit site;
    - at 390x664 and 768x1024 the backdrop's labels run into the "01 / 11" line;
    - tablets leave most of the width empty.
- **Non-goals:**
  - New device models, pairs, framing or camera (that was `device-pairs`).
  - Phone and tablet screenshots (that is `project-screens`, Agent 1).
  - Changing the project texts, stacks or the View more dialog's content.
- **Anti-goals:**
  - frame time worse than today's;
  - losing reduced motion, the still-image fallback without WebGL, keyboard access to every project, screen readers reading every project, either theme, or the View more dialog;
  - a pinned stage or anything else that keeps a control under the chat orb.

## Decided

### Breakpoint

- **Swipe deck below 720px wide, zigzag list from 720px** (a new Tailwind breakpoint, `--breakpoint-tab: 45rem`, giving a `tab:` variant).
- Why 720px:
  - The narrowest common tablet held upright is the iPad mini, 744px wide; it should get the tablet layout, not a phone deck stretched across a tablet (today's "most of the width empty").
  - Phones are at most about 430px wide upright, and foldables' inner screens under about 720px read better one project at a time.
  - Phones held sideways are mostly 740 to 932px wide and only 340 to 430px tall. The zigzag suits them better than a one-screen deck, because its rows have no fixed height.
  - Only small phones held sideways (about 640 to 670 wide, 360 to 375 tall) get the deck at a very short height. That case has its own rule under Swipe deck.
- Inside the zigzag, **1024px** (`lg`) splits the tablet arrangement from the desktop one, as the A mockup does.
- One layout renders at a time (`useMediaQuery`), never both hidden by CSS: two layouts would double the DOM, make screen readers read each project twice and need two 3D stages.

### Order, short names and finishes

- **Order:** a list of ids, `SHOWCASE_ORDER`, in a new `shared/data/showcase.ts`. `orderForShowcase()` sorts by it. Entries in `shared/data/projects.ts` are not moved, because Agent 1 adds screenshot fields to them in parallel.
  - `order` and `category` stay on each project: the chat API (`api/chat.ts`) and the résumé page sort engineering and QA projects by `order`.
  - A test fails if a featured project is missing from the list, listed twice, or an id names no project.
- **Short names:** `NEXT_LABELS` in the same file: `commission-monitoring-system` → `CMS`, `leads-management-system` → `LMS`, `tms` → `TMS`, `flux-fitness-tracker` → `Flux`. Only the Next button uses them; titles keep the full names.
  - A test fails if a featured title longer than 18 characters has no short name, so a future long name can't push the pill to two lines.
- **Finishes:** computed from position, `silver, black, white, silver, …` (`finishAt(position)`), when building each device slide. `deviceFinish` leaves the project type and data, since nothing would read it.
  - The stills page (`src/stills/main.ts`) renders each project with its position's finish. Run `npm run stills` again after this change. 6 of the 11 stills change: CADpractice, Commission, unwnd.cafe, Leads, Maneho.ai and Flux take new finishes. Flinki, Switchboard, TMS, Mythica and Reviva keep theirs.
- **Pairs:** unchanged per project. In the new order no two neighbours share a pair; `projectData.test.ts` keeps checking that, now in showcase order.

### Zigzag list (720px and wider)

- One list (`<ol>`, "Projects") of 11 rows, each an `<article>` labelled by its title. No Engineering and QA group headings, because the new order mixes the two; each panel still says its category in its meta line.
- **Desktop (1024px and wider):** text and devices side by side, `5fr / 7fr`, about 56px apart, in a column up to about 1240px wide. Even positions put the text on the left, odd positions on the right.
- **Tablet (720 to 1023px):** each row stacks. The devices come first, about 90% of the width, aligned left and right in turn. The text sits under them in two columns: index, meta, title and tagline on the left, the stack and buttons on the right. A hairline separates rows.
- **Panel:** today's `ProjectPanel` (index line `01 / 11`, meta, title, tagline, stack, View more, Visit site), now in normal flow: no stacking, no hidden panels.
- **Rows fade up** the first time they enter view (opacity and a 28px rise, about 0.7s on the site's easing). With reduced motion they appear at once.
- **The active row** is the one crossing the middle of the viewport (`useActiveStep`, as the nav does). It gets the live 3D stage and the animated backdrop; every other row shows its still.

### Swipe deck (under 720px)

The M2 mockup as approved, with these numbers:

- **The section** keeps its header, then a stage one screen tall (`100svh`, the top bar inside it). Nothing pins: the page scrolls through it to Experience.
- **Slides:** one project per screen width in a horizontal scroll-snap track (`scroll-snap-type: x mandatory`, `scroll-snap-stop: always`). Each slide has a media box and a text block:
  - The media box is 16px from each side, rounded, and holds the project's still on a static glow in its backdrop colours. Its height is `clamp(152px, 100svh - 508px, 332px)`, and `100svh - 483px` on screens 700px tall or less.
  - The text block has the index line with the category (`03 / 11 · QA Engineering`), the meta line, title, tagline, stack (at most five logos, then "+N more") and the View more and Visit site buttons.
  - Short screens (700px tall or less) get the compact type sizes.
  - Under 380px wide, the meta line's letter spacing tightens so it stays on one line.
- **The bottom strip:** the bottom 102px of the stage, left of a 104px column kept for the chat orb.
  - It holds a row with a quiet Previous button (44px, outlined, muted icon) beside the dots, and under it the Next pill (48px tall, the full width of the strip).
  - No slide content reaches it: the lowest slide content ends at least 4px above the controls at every size.
- **The Next pill:** cyan in dark (`#22d3ee`, text `#04121a`), teal in light (`#0e7490`, white text). On it:
  - A thumbnail of the next project's desktop screenshot (46 × 36, 40 × 36 under 380px).
  - The label `NEXT` in small mono capitals, then the next project's name, using its short name where it has one, so the text never needs a second line.
  - Its accessible name is its visible words plus the full name: "Next: CMS, Commission Monitoring System".
  - On the last project it reads `BACK TO FIRST Flinki` with Flinki's thumbnail and a loop icon, and goes back to 01.
  - When the project changes, the preview fades in; with reduced motion it swaps at once.
- **Dots:** one row of 11, current as an 18px cyan pill.
  - Colours: past `#6366f1`, upcoming `#64748b`, current `#22d3ee` (dark) or `#0891b2` (light). These all reach 3:1.
  - Like today's progress bar, the dots are a pointer shortcut: `aria-hidden` and out of the tab order. Previous and Next do the same job for keyboards and screen readers.
- **Moving:** finger swipe (native scrolling), mouse drag (by hand, with snapping), the ← and → keys on the focused deck, Previous, Next and the dots. Moves glide; with reduced motion they jump.
- **Screen readers and keyboards reach every slide:** slides stay in the accessibility tree, as today's hidden panels do. Focus that lands in another slide brings that slide into view at once.
- **Short screens** (the builder's call, after the builder check found the numbers above can't all hold below about 620px tall). Each step applies only where the previous one isn't enough:
  1. **Under 620px tall** (an iPhone SE in Safari is about 548px): the media box may shrink to 120px, and the stack keeps to one row. QA chips show two, then "+N more".
  2. **Under 520px tall and at least 560px wide** (small phones held sideways): the media box hides, as today's tiny fit hides the devices, and the text takes the tablet's two-column arrangement.
  3. **Under 520px tall and narrower:** the media box hides.
  4. **Anything that still doesn't fit** (very large text, 200% zoom): the slide's text block scrolls inside the slide. It never runs under the bottom strip.
  - Revised after QA attempt 1: under 640px tall, which takes in every phone held sideways, the stack is left out of the slide ("View more" still lists it), and Tab never reaches a slide that isn't on screen.
  - Revised after QA attempt 2: the media box gives way as far as the text needs, down to 48px, which only enlarged text reaches (the old fixed floor left a band of heights just above 520px where the buttons were cut). Where the text still has to scroll, the buttons stay in view: their row sticks to the bottom of the text block, or, held sideways, their column sticks to the top. Held sideways the controls share one row, and a text column taller than its block fades out at the bottom edge instead of being cut. Titles step down under 340px and 300px wide so no word breaks. DESIGN.md has the current steps and the measured limits.
- **Focus:** a 2px ring, `#f8fafc` on dark and `#0f172a` on light, 3px out, on Previous, Next and the deck.

### The live stage: one 3D view at a time

- A new `LiveStage` layer, aria-hidden and click-through, holds the animated `ProjectBackdrop` and the lazy `DeviceStage`. It sits over the active project's device cell:
  - In the zigzag, over the active row's cell. When the active row changes, it fades out, moves to the new row's cell, switches the slide (the pairs swap in place, as `device-pairs` decided) and fades back in.
  - In the deck, over the media box of the slide at rest. It hides while the track scrolls, so the stills move with the finger, and comes back on the new slide once the scroll settles.
- **Placement:** it measures the target cell's box against its positioning container (a `ResizeObserver` on both, plus a re-measure on every target change) and sets its own top, left, width and height.
- **DeviceStage** resizes to its container with a `ResizeObserver` instead of only on window resize, since the layer's size is set after it mounts.
- **Without WebGL:** the layer draws nothing (`fallback` is `null`), because every cell already shows its still. That keeps the still-image fallback everywhere.
- **The backdrop** draws only inside the live cell, clipped to its box with a soft edge, so its labels can never reach the text or the `01 / 11` line. Every other cell shows a static glow in its palette's colours.
  - Revised in QA attempt 3: its canvas reaches 24px past the box on every side, clipped back to it, with the same picture inside. Repainting every frame in exactly the 3D canvas's box made Edge's GPU process reset itself in about a third of phone runs (the rare 200–300ms freeze); 002c891 and `main` never did.
- **Cost:** one WebGL context and one pair of 2D backdrop canvases, as today. Stills load lazily, with `decoding="async"` and their width and height set so nothing shifts.

### Kept as today

The section header, the side nav and its current link, the top bar, the chat orb, the View more dialog, Visit site, the tech stack tiles and chips, both themes, and the reduced-motion rules for the 3D stage and the backdrop.

### Retired

The pinned stage and its scroll steps (`ScrollSteps`, `showcaseGeometry.ts`), the progress bar (`ProgressRail`), the height fit (`useViewportFit`) and the Engineering/QA grouping (`groupShowcase`), with their tests. The zigzag reuses `useActiveStep`.

## Approaches considered

- **Where the 3D view lives:**
  - *Chosen:* one `LiveStage` that moves to the active cell. One WebGL context, and switching slides is what `DeviceStage` already does.
  - *A stage in every row or slide.* Rejected: browsers drop the oldest WebGL context past about 16, and each costs memory and frame time.
  - *Portal the stage into the active cell.* Rejected: a portal into a new container remounts the scene, rebuilding it and re-uploading its textures on every move.
- **Switching layouts:**
  - *Chosen:* render one layout, picked by a media query.
  - *Render both and hide one with CSS.* Rejected: doubled DOM, projects read twice, two stages.
- **The order:**
  - *Chosen:* a list of ids.
  - *Move the entries in `projects.ts`.* Rejected: it clashes with Agent 1's parallel edits.
  - *Renumber `order`.* Rejected: `order` also sorts projects within a category for the chat API and the résumé.
- **Finishes:**
  - *Chosen:* computed from position.
  - *Re-assign `deviceFinish` by hand.* Rejected: it breaks again whenever the order changes.
- **Short names:**
  - *Chosen:* a map beside the order, used by one component.
  - *A `shortTitle` field on every project.* Rejected: it touches the entries Agent 1 is editing, for one consumer.
- **The deck's movement:**
  - *Chosen:* native scroll snap with mouse drag and keys, as tested in the mockup with real touch events.
  - *A carousel library.* Rejected: a new dependency for what the browser does natively.
- **The backdrop:**
  - *Chosen:* the one animated backdrop, clipped to the live cell, with static glows elsewhere.
  - *An animated backdrop in every row.* Rejected: 22 canvases, all drawing.

## Constraints

- **Rebase first:** build only after `device-pairs` merges, rebased onto main. Its QA round may still change it, so check `devices`, `devicesImageUrl`, `DeviceSlide` and `DeviceStage` again at rebase.
- **Agent 1:** `project-screens` adds `mobileImageUrl` and `tabletImageUrl` to entries in `shared/data/projects.ts`. This flow removes one line per entry (`deviceFinish`). Whichever merges second rebases, keeps both changes, and re-runs `npm run stills`.
- **`npm run stills`** needs Node 22.18 or later, Edge on the GPU and the network for fonts.
- Tests first; coverage stays at 80% or above; `docs/DESIGN.md`'s Projects Showcase section is rewritten to match.

## Testing

- **Unit and component tests** (Vitest, Testing Library), written first:
  - the order list, short names and finishes;
  - the layout switch at 720px;
  - the zigzag rows: order, alternating sides, the active row, stills;
  - the deck: controls, labels, Back to first, keys, focus bringing a slide into view, every slide readable;
  - the Next pill's accessible name;
  - `LiveStage` placement and hiding;
  - the retired pieces gone.
- **Browser checks** in headless Edge on the GPU, at 320x568, 375x548 (an iPhone SE in Safari), 360x740, 390x844, 390x664, 640x360, 768x1024, 1024x768 and 1440x900, dark and light:
  - no sideways scroll;
  - no control under the chat orb in the deck;
  - backdrop labels inside their cell;
  - nothing touching the `01 / 11` line;
  - every deck slide clear of the bottom strip;
  - finger swipe, mouse drag, keys and the dots;
  - reduced motion;
  - without WebGL (stills only).
- **Frame time:** main and the branch, built and measured back to back with Agent 2's harness (3 runs, 1440x900 and 390x844@3, a constant-speed scroll through `#projects`). Count image decodes in a trace across a project switch.
- **QA** then tests at 360, 390, 768, 1024 and 1440 wide (664 and 844 tall for phones): both themes, reduced motion, no WebGL, keyboard, screen reader, and frame time.

## Risks

- `device-pairs` changes in QA before it merges, so this design's references to its API need a re-check at rebase.
- Moving the live stage during a fast scroll could show a frame of the old pair in the new cell. The layer stays hidden until it is placed and the new slide is set.
- Stills decoding during scroll could cost frames. That is why the frame-time check counts decodes.
- Scroll snap in Safari on iOS isn't covered by the headless checks, which run Chromium. QA should try a real iPhone if one is at hand.

## Open questions for the user

A builder check (a fresh reader of this document) raised two questions that change what gets built. Both went to the user as flow asks (n3, n4). The plan carries each answer as a switch, so the build can start either way.

**Master's answers, 2026-11-29**, while the asks stay open for the user. A different answer from the user wins.
- n3: mirror, as in mockup A (plan Task 5b).
- n4: replaced by the user's own answer (below).

**The user's answer to n4, 2026-12-07** (given in Agent 1's session, passed on by Master): make the rows taller so more of each scene shows.
- The zigzag cell is taller than mockup A's 16:10. Its height stays one value, `ZIGZAG_CELL_ASPECT`, chosen on screenshots so every scene's figures, traces and labels show (plan Task 11).
- The labels stay inside the cell and clear of the `01 / 11` line.
- There is no pause before QA. Screenshots of the live row at 1440 and 768, dark and light, go in the flow's Output.

1. **Mirror the pair on every second zigzag row?**
   - In the approved A mockup, rows with the devices on the left also mirror the pair. The phone or tablet then stands on the outer edge, away from the text (row 02 in `shots/a-desktop-dark.png`).
   - The 3D rig has one orientation (companion on the right, rig turned left), and each project has one still.
   - **Yes, mirror (recommended, as approved):** mirrored slides place the companion on the left and turn the rig the other way, with the screens unchanged. `npm run stills` also renders a mirrored still for every project, 11 more images, each loaded only where it is shown. This is plan Task 5b.
   - **No:** one orientation everywhere. On every second row the companion device sits on the text's side.
2. **How much of the backdrop scenes should the zigzag show?**
   - The scenes are composed for a full stage. Their figures, traces and labels sit above and below the devices. A cell that hugs the pair, as in mockup A (whose backdrops were a plain glow), shows mostly the middle, behind the devices.
   - **Recommended:** build at mockup A's proportions with the cell's height as one tunable value. Before QA, show the user the live row's scene at 1440 and 768. If it reads too little, raise the cell height; rows get taller.
   - **Accept a glow:** keep A's proportions and stop there.
   - **Recompose the 11 scenes for a tight box:** a separate, larger piece of work with a new look to approve.

## Left to the builder

Exact spacing in the rows and the deck, within the numbers above; the live stage's fade timing; how the clipped backdrop's fade is tuned; the static glow's exact gradient; the stills' `sizes`; and how the zigzag's two-column tablet panel reflows long titles.
