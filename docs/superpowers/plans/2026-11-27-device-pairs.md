# Device pairs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each featured project shows one of four device pairs (laptop + phone, laptop + tablet, PC + phone, tablet + phone) in the 3D showcase, and has a still image of its pair.

**Architecture:**
- A `devices` field on each project picks the pair. The device rig builds all four models up front, sharing one set of materials, and shows the pair's two in fixed spots. The spots are fitted into today's composition box, so the camera framing and the backdrops never change.
- Each screen shows its own clone of the cached screenshot texture, cropped to its shape. Clones share one GPU upload.
- A dev-only page renders each pair. A Node command drives headless Edge through it and writes transparent WebPs into `public/projects/devices/`.

**Tech Stack:** React 19, three.js 0.187, Vite 8, Vitest 5 (jsdom), TypeScript 6, Node 24 (runs the `.ts` stills command directly).

**Spec:** `docs/superpowers/specs/2026-11-27-device-pairs-design.md`

## Global Constraints

- Pairs, in showcase order:
  - flinki `laptop+phone`
  - commission-monitoring-system `laptop+tablet`
  - unwnd-cafe `tablet+phone`
  - leads-management-system `laptop+tablet`
  - maneho-ai `pc+phone`
  - flux-fitness-tracker `tablet+phone`
  - cadpractice `laptop+phone`
  - switchboard `pc+phone`
  - tms `laptop+tablet`
  - mythica `tablet+phone`
  - reviva `pc+phone`
- Neighbouring projects never share a pair, and never share a finish.
- Screen shapes:
  - laptop: 16:10, today's
  - PC: 16:10, the same as the laptop
  - tablet: 4:3, landscape
  - phone: today's
- The tablet shows `tabletImageUrl`, or else the desktop shot cropped to 4:3 by `screenFocusX`. Phones keep today's shot or placeholder.
- No new motion between pairs: the new pair's devices appear in place at once. The intro stays: the lid opens, and the companion springs up.
- Camera: `COMPOSITION` (4.6 × 3.0), `MARGIN` and `frameDevices` stay as they are.
- Must keep:
  - reduced motion
  - the no-WebGL fallback
  - both themes
  - keyboard and screen-reader access
  - the View more dialog
- Leave the layout alone: `ProjectShowcase.tsx`, its panels and the stage placement. Only test fixtures change there.
- Run Vitest from PowerShell on `C:\portfolio-worktrees\device-pairs\portfolio`.
- Commit style: a conventional title, then one line per changed file saying why. No AI credit lines.

## Review Focus

1. Pair switch where the same device stays but its role changes (tablet: companion in laptop + tablet, main in tablet + phone). It must jump to the new spot and size at once, never keep the old spot. Pinned in Task 3: "moves the tablet to centre stage when it becomes the main device".
2. A device coming back after being hidden must not flash the old project's screenshot. Pinned in Task 4: "shows nothing old on a device that comes back, only the new project's screen".
3. Laptop and tablet showing one screenshot with two crops at once. The two must not fight over one texture's crop. Pinned in Task 4: "crops one screenshot two ways for laptop and tablet".
4. Reduced motion, or a slide set before the intro: the companion must not spring up early or late. Pinned in Task 3: "keeps the companion away until the intro, whatever the pair".
5. Projects added later without a still: the fallback still shows the desktop screenshot. Pinned in Task 5: "falls back to the desktop screenshot when the pair has no still".

---

### Task 1: Pairs in the data

**Files:**
- Modify:
  - `shared/types/project.ts`
  - `shared/data/projects.ts`
  - `portfolio/src/components/three/devices/deviceTypes.ts`
  - `portfolio/src/components/projects/deviceSlides.ts`
  - `portfolio/src/components/three/devices/deviceMotion.ts`
  - `portfolio/src/components/three/devices/screenFeed.ts`
- Create: `portfolio/src/components/three/devices/devicePairs.ts`
- Test:
  - `portfolio/src/components/projects/projectData.test.ts`
  - `portfolio/src/components/projects/deviceSlides.test.ts`
  - `portfolio/src/components/three/devices/devicePairs.test.ts`
  - fixtures in `testProjects.ts`, `ProjectShowcase.test.tsx`, `DeviceStage.test.tsx`, `deviceScene.test.ts`, `ScreenshotFallback.test.tsx`

**Interfaces:**
- Produces:
  - `type DevicePair = 'laptop+phone' | 'laptop+tablet' | 'pc+phone' | 'tablet+phone'` (shared/types)
  - `Project.devices: DevicePair`, with optional `tabletImageUrl` and `devicesImageUrl`; `showPhone` removed
  - `type DeviceKind = 'laptop' | 'pc' | 'tablet' | 'phone'` (deviceTypes)
  - `DeviceSlide`: `{ id, label, devices: DevicePair, desktopUrl, tabletUrl, mobileUrl, stillUrl, finish, desktopFocusX }`; every url is `string | null`
  - in `devicePairs.ts`:
    - `PAIR_DEVICES: Readonly<Record<DevicePair, { main: DeviceKind; companion: DeviceKind }>>`
    - `pairHas(pair, kind): boolean`
    - `describePair(pair): string`, for example "a laptop and a phone" or "a desktop and a phone"

- [ ] Write failing tests:
  - projectData:
    - "gives each project the device pair from the plan": exact id → pair map
    - "never puts the same pair on neighbouring projects"
    - "gives phone screenshots only to projects with a phone, and tablet screenshots only to projects with a tablet"
    - drop "shows a phone for every project except CMS and Leads"
  - deviceSlides:
    - maps `devices`, `tabletUrl` and `stillUrl`, each null when the project has none
  - devicePairs:
    - main and companion per pair; `pairHas`
    - `describePair('pc+phone') === 'a desktop and a phone'`
- [ ] Run them and see them fail: `npx vitest run src/components/projects src/components/three/devices/devicePairs.test.ts`
- [ ] Implement the types, data, `devicePairs.ts` and `toDeviceSlide`. In motion and feed, replace `slide.showPhone` with `pairHas(slide.devices, 'phone')` for now. Update the fixtures.
- [ ] Run the whole suite and `npm run typecheck`. Expect it to pass.
- [ ] Commit: `feat: give every featured project a device pair`

### Task 2: Tablet and PC models

**Files:**
- Create:
  - `portfolio/src/components/three/devices/tabletModel.ts`
  - `portfolio/src/components/three/devices/pcModel.ts`
  - `portfolio/src/components/three/devices/deviceModel.ts`
- Test: `portfolio/src/components/three/devices/models.test.ts`

**Interfaces:**
- Produces:
  - `interface DeviceModel { readonly group: Group; readonly screen: ScreenLayers; readonly screenAspect: number; dispose(): void }`
  - `createTablet(materials: DeviceMaterials): DeviceModel`: group `tablet`, screen `tablet-screen`
  - `createPc(materials: DeviceMaterials): DeviceModel`: group `pc`, screen `pc-screen`
  - `createGeometryTracker()` returns `{ track, disposeAll }`

- [ ] Write failing tests:
  - tablet:
    - "stands on the ground": box min.y ≈ 0
    - "has a 4:3 screen in landscape": aspect ≈ 1.333
    - "tips back like the laptop lid": the screen's normal leans up
    - names its parts
    - disposes its geometry
  - PC:
    - "stands on the ground"
    - "has the laptop's screen shape": aspect ≈ 1.6
    - "is taller than the open laptop but within the composition": max.y between 2.1 and 2.45
    - "has a keyboard in front of the screen"
    - names its parts
    - disposes its geometry
  - both: "uses the shared materials, so a finish recolours it": the body mesh material is `materials.body`
- [ ] Run and see them fail.
- [ ] Implement them with `createRoundedSlab`, `createRoundedPlane` and `createScreenLayers`.
  - Tablet: about 2.8 × 2.1 world units, tipped back 0.2 rad, on a stand with a ground plate and a back strut.
  - PC: about 3.0 wide, panel bottom raised about 0.35 on a bent-plate stand, chin in `materials.body`, glass `materials.glass`, keyboard keys an `InstancedMesh` in `materials.keys`.
- [ ] Run and see them pass. Commit: `feat: model a tablet and a PC that match the laptop and phone`

### Task 3: Four devices in one rig, fitted into one framing

**Files:**
- Create:
  - `portfolio/src/components/three/devices/pairLayout.ts`
  - `portfolio/src/components/three/devices/pairLayout.test.ts`
- Modify:
  - `deviceRig.ts`
  - `deviceMotion.ts`
- Test: `deviceScene.test.ts`

**Interfaces:**
- Produces:
  - `interface Spot { readonly x: number; readonly z: number; readonly turnY: number; readonly scale: number }`
  - `PAIR_LAYOUT: Readonly<Record<DevicePair, { main: Spot; companion: Spot }>>`
  - `DeviceRig`:
    - `{ materials, models: Readonly<Record<DeviceKind, DeviceModel>>, laptop: LaptopModel, setPair(pair): void, applyPose(pose): void, dispose() }`
    - `DevicePose { lidAngle, mainX, companionPresence, leanX, leanY }`
  - the motion springs: `lid`, `companion`, `mainX`, `leanX`, `leanY`

- [ ] Write failing tests:
  - pairLayout:
    - "fits every pair inside the frame at every canvas shape": aspects 0.6, 0.8, 1, 1.25, 1.533, 2, 2.5; every visible non-shadow mesh's world box corners project within NDC ±1
    - "fills the frame about as fully as today's laptop + phone": limiting-axis extent ≥ 0.85 × the laptop + phone one
    - "keeps the two devices of a pair apart": the footprints in rig space don't overlap
  - deviceScene:
    - "shows only the pair's two devices"
    - "moves the tablet to centre stage when it becomes the main device": laptop + tablet then tablet + phone; the tablet's spot equals `PAIR_LAYOUT['tablet+phone'].main` straight after `setSlide`, with no update
    - "keeps the companion away until the intro, whatever the pair": pc + phone, before the intro, the phone is hidden and the PC is visible
    - "tweens the finish on every device": PC body colour reaches the target
  - Rewrite "hides the phone and centres the laptop when the slide has no phone" as "swaps the phone for a tablet at once".
- [ ] Run and see them fail.
- [ ] Implement:
  - `setPair` places each model at its spot (position, rotation.y, scale) and sets `visible` for the pair. Shadows are children of their model groups. The companion's shadow stays on the ground.
  - `mainX` springs only when the main device is the same before and after. Otherwise it snaps.
  - Tune the spots until the fit tests pass.
- [ ] Run the suite. Screenshot all four pairs with the dev server (the `shots.mjs` harness) and adjust the spots by eye within the tests. Commit: `feat: show each project's device pair in the 3D showcase`

### Task 4: Screens for every device

**Files:**
- Modify:
  - `screenFeed.ts`
  - `screenLayers.ts` (add `clear()`)
  - `deviceScene.ts` (add `screensReady(): Promise<void>`)
- Test:
  - `deviceScene.test.ts`
  - `screenLayers.test.ts`

**Interfaces:**
- Consumes: `rig.models`, `pairHas`, `PAIR_DEVICES`
- Produces:
  - `DeviceScene.screensReady(): Promise<void>`: resolves once every screen of the current slide shows its picture or placeholder
  - `ScreenLayers.clear(): void`

- [ ] Write failing tests:
  - "shows the desktop screenshot on the PC"
  - "crops one screenshot two ways for laptop and tablet": the laptop view repeat.x ≈ 1.6/2.02, the tablet view ≈ 1.333/2.02, both sharing the loaded texture's `source`
  - "shows the tablet screenshot when the project has one": tablet → `tabletUrl`
  - "shows nothing old on a device that comes back, only the new project's screen"
  - "resolves screensReady once every screen has its picture"
  - "disposes the views it no longer shows"
  - "prefetches the tablet's screenshot of nearby slides"
  - screenLayers: "clear empties both layers"
  - Adapt the existing feed tests to compare `map.source` instead of the texture object.
- [ ] Run and see them fail.
- [ ] Implement:
  - Slots keyed by `DeviceKind`. `present()` clones the cached texture (`texture.clone()`), fits the clone with `coverTransform`, and initialises it.
  - Views dropped by `commit()` or `clear()` are disposed. `cache.pin` gets the bases behind the displayed views.
  - Entering slots are cleared and shown at once.
- [ ] Run and see them pass. Commit: `feat: put each project's screens on the tablet and PC`

### Task 5: Still image of each pair

**Files:**
- Create:
  - `portfolio/stills.html`
  - `portfolio/src/stills/main.ts`
  - `portfolio/src/stills/stillSpec.ts`
  - `portfolio/src/stills/stillSpec.test.ts`
  - `portfolio/scripts/render-device-stills.ts`
  - `portfolio/scripts/headlessEdge.ts`
  - `portfolio/public/projects/devices/<id>.webp` × 11
- Modify:
  - `portfolio/package.json` (`"stills"`)
  - `portfolio/tsconfig.node.json` (include `scripts`)
  - `portfolio/eslint.config.js` (node globals for `scripts/**`)
  - `shared/data/projects.ts` (`devicesImageUrl`)
  - `ScreenshotFallback.tsx` and its test
  - `docs/DESIGN.md`

**Interfaces:**
- Produces:
  - `STILL_SIZE = { width: 1380, height: 900 }` (the composition's 23:15)
  - `STILL_QUALITY = 0.9`
  - `stillPath(id: string): string` returning `/projects/devices/<id>.webp`
  - `window.deviceStills = { ids: string[], render(id: string): Promise<string> }`, the WebP data URL, set by `src/stills/main.ts`

- [ ] Write failing tests:
  - stillSpec: "renders stills in the composition's shape"; "names each still after its project"
  - projectData: "gives every project a still of its devices, in public/"
  - ScreenshotFallback:
    - "shows the still of the project's devices without WebGL": alt "Flinki on a laptop and a phone"
    - "falls back to the desktop screenshot when the pair has no still"
- [ ] Run and see them fail.
- [ ] Implement the page and the command:
  - The page creates the scene on a canvas of `STILL_SIZE`, plays the intro at once, then for each id calls `setSlide(immediate)`, awaits `screensReady()`, updates, renders and returns `canvas.toDataURL('image/webp', STILL_QUALITY)`.
  - The command starts Vite with `createServer` on a free port, launches headless Edge on the GPU, writes each file, and closes both.
- [ ] Run `npm run stills`. Look at all 11 files on a dark and a light background. Add `devicesImageUrl` to the data.
- [ ] Update DESIGN.md under Projects Showcase:
  - devices and pairs
  - screens
  - the No WebGL line
  - a Stills entry naming `npm run stills` and when to re-run it
- [ ] Run the suite. Commit: `feat: render a still of each project's devices for the no-WebGL fallback`

### Task 6: Verify and hand over

- [ ] `npm run lint`, `npm run build`, the root `npm run typecheck`, and Vitest coverage from PowerShell. All must pass, with coverage ≥ 80%.
- [ ] Screenshots at 360, 390, 768, 1024 and 1440 wide in both themes, plus reduced motion and no WebGL, through `shots.mjs` on a production preview.
- [ ] Frame time with `frametime.mjs`, the same as the baseline (3 runs, desktop and phone). p95 must be no worse than 8.5 / 8.4 ms.
- [ ] Code review (a fresh reviewer), then fix what it finds.
- [ ] Record the flow:
  - `flow self-check`
  - `flow result`, `flow summary`, `flow test-step` ×n and `flow change`
  - `flow pr --base main`
- [ ] Message Master, since there is no QA session yet.
