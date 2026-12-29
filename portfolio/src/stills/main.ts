// The page behind `npm run stills` (stills.html): draws each featured project
// on its two devices, at rest, on a transparent canvas, and hands the picture
// back as a WebP data URL. scripts/render-device-stills.ts saves the files.
import { featuredProjects } from '../../../shared/data/projects'
import { toDeviceSlide } from '../components/projects/deviceSlides'
import { orderForShowcase } from '../components/projects/showcaseOrder'
import { createDeviceScene } from '../components/three/devices/deviceScene'
import { parseStillKey, STILL_QUALITY, STILL_SIZE, stillKeysFor, stillPath, stillProblems } from './stillSpec'

interface RenderedStill {
  /** Where the file goes under public/. */
  readonly path: string
  readonly dataUrl: string
}

export interface DeviceStills {
  /** The render keys for the asked projects, or for every project when none is asked for. */
  keysFor(projectIds: readonly string[]): string[]
  render(key: string): Promise<RenderedStill>
}

declare global {
  interface Window {
    deviceStills?: DeviceStills
  }
}

const canvas = document.createElement('canvas')
canvas.style.width = `${STILL_SIZE.width}px`
canvas.style.height = `${STILL_SIZE.height}px`
document.body.append(canvas)

const scene = createDeviceScene(canvas)
if (!scene) throw new Error('WebGL is unavailable here, so the stills cannot be drawn.')
scene.resize(STILL_SIZE.width, STILL_SIZE.height)
scene.playIntro({ immediate: true })

// In showcase order, because a project's finish follows its place in the showcase.
const projects = orderForShowcase(featuredProjects.filter((project) => project.isFeatured))
// The placeholder phone screens draw text in these. Canvas text alone never
// makes the browser fetch a font, so they are loaded before the first still.
const PLACEHOLDER_FONTS = [
  { family: 'Syne', spec: "700 220px 'Syne'" },
  { family: 'DM Sans', spec: "500 34px 'DM Sans'" },
] as const

function fontIsLoaded(family: string): boolean {
  let loaded = false
  document.fonts.forEach((face) => {
    if (face.family.replace(/["']/g, '') === family && face.status === 'loaded') loaded = true
  })
  return loaded
}

// fonts.check() says yes when no face matches at all, as when the font
// stylesheet never arrived offline, so this looks for a loaded face instead.
// Asked lazily: by the first still, the page's stylesheet is in.
let fontsReady: Promise<boolean> | null = null
const loadFonts = (): Promise<boolean> =>
  (fontsReady ??= Promise.all(PLACEHOLDER_FONTS.map((font) => document.fonts.load(font.spec))).then(
    () => PLACEHOLDER_FONTS.every((font) => fontIsLoaded(font.family)),
    () => false,
  ))

window.deviceStills = {
  // Each project twice: plain, and mirrored for zigzag rows with the devices on the left.
  keysFor: (projectIds) =>
    stillKeysFor(
      projects.map((project) => project.id),
      projectIds,
    ),
  async render(key) {
    const { projectId, mirrored } = parseStillKey(key)
    const project = projects.find((candidate) => candidate.id === projectId)
    if (!project) throw new Error(`No featured project "${projectId}".`)
    const fontsLoaded = await loadFonts()
    scene.setSlide(toDeviceSlide(project, projects.indexOf(project), { mirrored }), { immediate: true })
    const problems = stillProblems(key, await scene.screensReady(), fontsLoaded)
    if (problems.length > 0) throw new Error(problems.join('\n'))
    scene.update(performance.now())
    scene.render()
    // Read in the same task as the render, before the browser clears the canvas.
    return { path: stillPath(project.id, mirrored), dataUrl: canvas.toDataURL('image/webp', STILL_QUALITY) }
  },
}
