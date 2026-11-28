// The page behind `npm run stills` (stills.html): draws each featured project
// on its two devices, at rest, on a transparent canvas, and hands the picture
// back as a WebP data URL. scripts/render-device-stills.ts saves the files.
import { featuredProjects } from '../../../shared/data/projects'
import { toDeviceSlide } from '../components/projects/deviceSlides'
import { createDeviceScene } from '../components/three/devices/deviceScene'
import { STILL_QUALITY, STILL_SIZE, stillPath } from './stillSpec'

interface RenderedStill {
  /** Where the file goes under public/. */
  readonly path: string
  readonly dataUrl: string
}

export interface DeviceStills {
  readonly ids: readonly string[]
  render(projectId: string): Promise<RenderedStill>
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

const projects = featuredProjects.filter((project) => project.isFeatured)
// The placeholder phone screens draw text in these; canvas text alone never
// makes the browser fetch a font, so load them before the first still.
const fontsLoaded = Promise.all([document.fonts.load("700 220px 'Syne'"), document.fonts.load("500 34px 'DM Sans'")])

window.deviceStills = {
  ids: projects.map((project) => project.id),
  async render(projectId) {
    const project = projects.find((candidate) => candidate.id === projectId)
    if (!project) throw new Error(`No featured project "${projectId}".`)
    await fontsLoaded
    scene.setSlide(toDeviceSlide(project), { immediate: true })
    await scene.screensReady()
    scene.update(performance.now())
    scene.render()
    // Read in the same task as the render, before the browser clears the canvas.
    return { path: stillPath(project.id), dataUrl: canvas.toDataURL('image/webp', STILL_QUALITY) }
  },
}
