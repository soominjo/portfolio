# Featured Projects device pairs: design

Date: 2026-11-27. Status: approved by the user through Master, with two changes (below). Flow `device-pairs`, built by Agent 2.
Background: the redesign plan in the outside agent's log, `2026-11-27-projects-redesign-plan.md` (its device pairs table and "device-pairs" item).

## Intent

The Featured Projects section shows every project on a 3D laptop, with a phone beside it for most. The user wants
tablet and PC devices too, and each project on one of four pairs: laptop + phone, laptop + tablet, PC + phone or
tablet + phone. Neighbouring projects never share a pair, as they already never share a device finish. This flow
builds the devices, the pairs and a still image of each pair. The section's layout is redesigned later, in its own
flow, once the user picks one of the layout mockups.

## Goals, non-goals, anti-goals

- **Goals:**
  - tablet and PC models that match the laptop and phone, in all three finishes
  - one framing that fits all four pairs
  - a `devices` field per project, from the plan's table
  - each device showing the right screen
  - a still image of each pair, made by a command that can be run again
- **Non-goals:**
  - the section's layout (`ProjectShowcase.tsx`, its panels, where the stage sits)
  - the phone and tablet screenshots, which come in the later `project-screens` flow
  - new motion between pairs
- **Anti-goals:**
  - a camera or backdrop that jumps between projects
  - frame time worse than today's
  - losing reduced motion, the no-WebGL fallback, either theme, keyboard access, screen readers or the View more dialog

## Decided

- **Data:**
  - `devices: 'laptop+phone' | 'laptop+tablet' | 'pc+phone' | 'tablet+phone'` (main device first) replaces `showPhone`.
  - Two optional fields join it:
    - `tabletImageUrl` (empty for now)
    - `devicesImageUrl` (the pair's still)
  - Pairs, from the plan:

| # | Project | Pair |
|---|---|---|
| 1 | Flinki | laptop + phone |
| 2 | Commission Monitoring System | laptop + tablet |
| 3 | unwnd.cafe | tablet + phone |
| 4 | Leads Management System | laptop + tablet |
| 5 | Maneho.ai | PC + phone |
| 6 | Flux | tablet + phone |
| 7 | CADpractice | laptop + phone |
| 8 | Switchboard | PC + phone |
| 9 | Talent Management System | laptop + tablet |
| 10 | Mythica | tablet + phone |
| 11 | Reviva | PC + phone |

- **Models:** each shares the laptop's materials, so a finish recolours all four devices at once.
  - **Tablet:** a 4:3 screen in landscape, on a slim stand, tipped back like the laptop's lid. It has a thin bezel and a front camera.
  - **PC:** an all-in-one with a 16:10 screen (the laptop's shape), a chin in the finish colour, a bent-plate stand and a slim keyboard in front.
- **Framing:** one composition box, today's 4.6 × 3.0 world units. Every pair is placed to fit inside it, so the camera and the backdrop scenes (sized from that box) never move between projects.
- **Screens:**
  - The laptop and PC show the desktop screenshot, cover-cropped to 16:10 by `screenFocusX`, as today.
  - The tablet shows `tabletImageUrl`. Without one, it shows a 4:3 crop of the desktop screenshot, centred on `screenFocusX`. For Commission, Leads and TMS the crop is final: they have no live site, and the user decided on the crop (D18).
  - The phone keeps today's screenshot or generated placeholder.
- **Stills:**
  - One transparent WebP per project in `public/projects/devices/`, rendered from the real 3D scene. The transparency lets it sit on either theme.
  - The no-WebGL fallback shows it now. Layouts that show many projects at once will use it later.

## Changes from Master on approval

1. **Switching projects:** no new sink, rise or glide motion. Use the simplest switch that works with today's mechanism; the layout flow designs motion after the user picks a layout. So:
   - the two devices of the new pair appear in place at once
   - the screens cross-fade and the finish tweens as today
   - the intro stays as today: the lid opens, and the companion device springs up as the phone does now
2. **Stills script:** a documented command that can be run again (`npm run stills`, documented in `docs/DESIGN.md` under Projects Showcase). The stills show the device screens, so `project-screens` re-runs it after adding the phone and tablet screenshots.

## Approaches considered

- **Screens sharing one screenshot:** in laptop + tablet, one desktop screenshot is cropped two ways. Three ways to do it:
  - *Chosen:* each screen shows its own clone of the cached texture, with its own crop. Clones share one GPU upload (three.js keys GPU textures by source).
  - *Load the image twice.* Rejected: two uploads and two cache entries for one file.
  - *Crop through mesh UVs.* Rejected: the crop depends on each image's shape, so the geometry would change per project.
- **Stills:**
  - *Chosen:* a script renders them from the real scene in headless Edge on the GPU, and the files are committed.
  - *Rendering at runtime.* Rejected: the fallback exists exactly when WebGL can't run.
  - *Hand-made images.* Rejected: they would drift from the models.
- **Fitting the pairs:**
  - *Chosen:* each pair is placed to fit today's composition box.
  - *A camera that reframes per pair.* Rejected: it would move the camera and the backdrop scenes on every switch.

## Left to the builder

The exact sizes and spots of each model in each pair, within the fit test; the still's pixel size; the stand and
keyboard details.
