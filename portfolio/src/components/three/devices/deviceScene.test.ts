import { Texture, type Camera, type Group, type Mesh, type MeshBasicMaterial, type MeshPhysicalMaterial } from 'three'
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { createDeviceScene, type DeviceScene } from './deviceScene'
import type { DeviceSlide } from './deviceTypes'
import { FINISHES } from './finishes'
import { LID_CLOSED, LID_OPEN } from './laptopModel'
import { layoutFor, PAIR_LAYOUT } from './pairLayout'

interface FakeRenderer {
  setSize: Mock
  render: Mock
  dispose: Mock
  compileAsync: Mock
}

const control = vi.hoisted(() => ({ renderers: [] as FakeRenderer[], failRenderer: false, failCompile: false }))

// Everything in three stays real except the renderer, which needs WebGL.
vi.mock('three', async (importOriginal) => {
  const actual = await importOriginal<typeof import('three')>()
  class FakeWebGLRenderer {
    outputColorSpace = ''
    toneMapping = 0
    capabilities = { getMaxAnisotropy: () => 8 }
    setSize = vi.fn()
    setPixelRatio = vi.fn()
    render = vi.fn()
    dispose = vi.fn()
    initTexture = vi.fn()
    compileAsync = vi.fn(() => (control.failCompile ? Promise.reject(new Error('context lost')) : Promise.resolve(new Set())))
    constructor() {
      if (control.failRenderer) throw new Error('WebGL unavailable')
      control.renderers.push(this)
    }
  }
  return { ...actual, WebGLRenderer: FakeWebGLRenderer }
})

interface Deferred {
  promise: Promise<Texture>
  resolve: (texture: Texture) => void
  reject: (error: Error) => void
}

function deferred(): Deferred {
  let resolve: Deferred['resolve'] = () => {}
  let reject: Deferred['reject'] = () => {}
  const promise = new Promise<Texture>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function screenshot(width = 1440, height = 713): Texture {
  const texture = new Texture()
  texture.image = { width, height }
  vi.spyOn(texture, 'dispose')
  return texture
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

const ALPHA: DeviceSlide = {
  id: 'alpha',
  label: 'Alpha',
  devices: 'laptop+phone',
  desktopUrl: '/alpha.webp',
  tabletUrl: null,
  mobileUrl: '/alpha-mobile.webp',
  stillUrl: null,
  finish: 'silver',
  desktopFocusX: 0.5,
}
const BETA: DeviceSlide = {
  id: 'beta',
  label: 'Beta',
  devices: 'laptop+tablet',
  desktopUrl: '/beta.webp',
  tabletUrl: null,
  mobileUrl: null,
  stillUrl: null,
  finish: 'black',
  desktopFocusX: 0.5,
}

function setup() {
  const loads = new Map<string, Deferred>()
  const loadTexture = vi.fn((url: string) => {
    const pending = deferred()
    loads.set(url, pending)
    return pending.promise
  })
  const placeholder = new Texture()
  const createPlaceholder = vi.fn(() => placeholder)
  const onChange = vi.fn()
  const canvas = document.createElement('canvas')
  const scene = createDeviceScene(canvas, { loadTexture, createPlaceholder, onChange }) as DeviceScene
  return { scene, loads, loadTexture, placeholder, createPlaceholder, onChange }
}

/** Steps the scene in 16 ms frames; returns the last update's result. */
function runFor(scene: DeviceScene, ms: number): boolean {
  let moving = true
  for (let now = 0; now <= ms; now += 16) moving = scene.update(now)
  return moving
}

function object<T>(scene: DeviceScene, name: string): T {
  return scene.scene.getObjectByName(name) as T
}

function screenMap(scene: DeviceScene, name: string): Texture | null {
  return object<Mesh<never, MeshBasicMaterial>>(scene, name).material.map
}

/** Each screen shows its own cropped copy of a picture; this is the picture it copies. */
function shownSource(scene: DeviceScene, name: string): Texture['source'] | null {
  return screenMap(scene, name)?.source ?? null
}

describe('createDeviceScene', () => {
  beforeEach(() => {
    control.renderers.length = 0
    control.failRenderer = false
    control.failCompile = false
  })

  it('returns null when WebGL is unavailable', () => {
    control.failRenderer = true
    expect(createDeviceScene(document.createElement('canvas'))).toBeNull()
  })

  it('sizes the renderer and camera on resize', () => {
    const { scene } = setup()
    scene.resize(800, 500)
    scene.render()
    const renderer = control.renderers[0]
    expect(renderer.setSize).toHaveBeenCalledWith(800, 500, false)
    const camera = renderer.render.mock.calls[0][1] as Camera & { aspect: number }
    expect(camera.aspect).toBeCloseTo(1.6)
  })

  it('shows the laptop screenshot once it loads', async () => {
    const { scene, loads, onChange } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    onChange.mockClear()
    const alpha = screenshot()
    loads.get('/alpha.webp')?.resolve(alpha)
    await flush()
    expect(shownSource(scene, 'laptop-screen-base')).toBe(alpha.source)
    expect(onChange).toHaveBeenCalled()
  })

  it('crops a wide screenshot to the laptop screen', async () => {
    const { scene, loads } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    const alpha = screenshot(2000, 1000)
    loads.get('/alpha.webp')?.resolve(alpha)
    await flush()
    expect(screenMap(scene, 'laptop-screen-base')?.repeat.x).toBeCloseTo(0.8)
    expect(screenMap(scene, 'laptop-screen-base')?.offset.x).toBeCloseTo(0.1)
  })

  it('shows the desktop screenshot on the PC, cropped like the laptop', async () => {
    const { scene, loads } = setup()
    scene.setSlide({ ...ALPHA, devices: 'pc+phone' }, { immediate: true })
    const alpha = screenshot(2000, 1000)
    loads.get('/alpha.webp')?.resolve(alpha)
    await flush()
    expect(shownSource(scene, 'pc-screen-base')).toBe(alpha.source)
    expect(screenMap(scene, 'pc-screen-base')?.repeat.x).toBeCloseTo(0.8)
  })

  it('crops one screenshot two ways for the laptop and the tablet', async () => {
    const { scene, loads } = setup()
    scene.setSlide(BETA, { immediate: true })
    const beta = screenshot(2000, 1000)
    loads.get('/beta.webp')?.resolve(beta)
    await flush()
    expect(shownSource(scene, 'laptop-screen-base')).toBe(beta.source)
    expect(shownSource(scene, 'tablet-screen-base')).toBe(beta.source)
    expect(screenMap(scene, 'laptop-screen-base')?.repeat.x).toBeCloseTo(1.6 / 2)
    expect(screenMap(scene, 'tablet-screen-base')?.repeat.x).toBeCloseTo(4 / 3 / 2)
    expect(beta.repeat.x).toBe(1)
  })

  it('uploads a screenshot once when the laptop and the tablet both show it', async () => {
    const { scene, loads } = setup()
    scene.setSlide(BETA, { immediate: true })
    const beta = screenshot(2000, 1000)
    beta.needsUpdate = true
    const version = beta.source.version
    loads.get('/beta.webp')?.resolve(beta)
    await flush()
    expect(shownSource(scene, 'tablet-screen-base')).toBe(beta.source)
    expect(beta.source.version).toBe(version)
  })

  it("centres the tablet's crop on the side the project keeps", async () => {
    const { scene, loads } = setup()
    scene.setSlide({ ...BETA, desktopFocusX: 0 }, { immediate: true })
    loads.get('/beta.webp')?.resolve(screenshot(2000, 1000))
    await flush()
    expect(screenMap(scene, 'tablet-screen-base')?.offset.x).toBe(0)
  })

  it('shows the tablet screenshot when the project has one', async () => {
    const { scene, loads } = setup()
    scene.setSlide({ ...BETA, tabletUrl: '/beta-tablet.webp' }, { immediate: true })
    const [desktop, tablet] = [screenshot(), screenshot(1024, 768)]
    loads.get('/beta.webp')?.resolve(desktop)
    loads.get('/beta-tablet.webp')?.resolve(tablet)
    await flush()
    expect(shownSource(scene, 'tablet-screen-base')).toBe(tablet.source)
    expect(shownSource(scene, 'laptop-screen-base')).toBe(desktop.source)
  })

  it("shows nothing old on a device that comes back, only the new project's screen", async () => {
    const { scene, loads } = setup()
    scene.playIntro({ immediate: true })
    scene.setSlide(BETA, { immediate: true })
    loads.get('/beta.webp')?.resolve(screenshot())
    await flush()
    scene.setSlide(ALPHA, { immediate: false })
    scene.setSlide({ ...BETA, id: 'gamma', desktopUrl: '/gamma.webp' }, { immediate: false })
    expect(screenMap(scene, 'tablet-screen-base')).toBeNull()
    expect(screenMap(scene, 'tablet-screen-top')).toBeNull()
    const gamma = screenshot()
    loads.get('/gamma.webp')?.resolve(gamma)
    await flush()
    expect(shownSource(scene, 'tablet-screen-base')).toBe(gamma.source)
    expect(screenMap(scene, 'tablet-screen-top')).toBeNull()
  })

  it('resolves screensReady once every screen of the slide has its picture', async () => {
    const { scene, loads } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    let ready = false
    void scene.screensReady().then(() => {
      ready = true
    })
    loads.get('/alpha.webp')?.resolve(screenshot())
    await flush()
    expect(ready).toBe(false)
    loads.get('/alpha-mobile.webp')?.resolve(screenshot(351, 752))
    await flush()
    expect(ready).toBe(true)
  })

  it('reports a screenshot that failed to load, so a still is never saved with a placeholder by mistake', async () => {
    const { scene, loads } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    loads.get('/alpha.webp')?.reject(new Error('corrupt image'))
    loads.get('/alpha-mobile.webp')?.resolve(screenshot(351, 752))
    await expect(scene.screensReady()).resolves.toEqual({ failedUrls: ['/alpha.webp'] })
  })

  it('reports no failures when every screen got its picture, or a placeholder it was meant to show', async () => {
    const { scene, loads } = setup()
    scene.setSlide({ ...ALPHA, mobileUrl: null }, { immediate: true })
    loads.get('/alpha.webp')?.resolve(screenshot())
    await expect(scene.screensReady()).resolves.toEqual({ failedUrls: [] })
  })

  it('frees the copies of pictures it no longer shows', async () => {
    const { scene, loads } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    loads.get('/alpha.webp')?.resolve(screenshot())
    await flush()
    const shown = screenMap(scene, 'laptop-screen-base') as Texture
    const dispose = vi.spyOn(shown, 'dispose')
    scene.setSlide({ ...BETA, devices: 'laptop+phone' }, { immediate: true })
    loads.get('/beta.webp')?.resolve(screenshot())
    await flush()
    expect(dispose).toHaveBeenCalled()
  })

  it('crops toward the side the slide asks to keep', async () => {
    const { scene, loads } = setup()
    scene.setSlide({ ...ALPHA, desktopFocusX: 0 }, { immediate: true })
    const alpha = screenshot(2000, 1000)
    loads.get('/alpha.webp')?.resolve(alpha)
    await flush()
    expect(screenMap(scene, 'laptop-screen-base')?.offset.x).toBe(0)
  })

  it('ignores a texture that resolves after a newer slide', async () => {
    const { scene, loads } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    scene.setSlide({ ...BETA, devices: 'laptop+phone' }, { immediate: true })
    const beta = screenshot()
    loads.get('/beta.webp')?.resolve(beta)
    await flush()
    loads.get('/alpha.webp')?.resolve(screenshot())
    await flush()
    expect(shownSource(scene, 'laptop-screen-base')).toBe(beta.source)
  })

  it('falls back to the placeholder when a screenshot fails', async () => {
    const { scene, loads, placeholder } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    loads.get('/alpha.webp')?.reject(new Error('404'))
    await flush()
    expect(shownSource(scene, 'laptop-screen-base')).toBe(placeholder.source)
  })

  it('shows the placeholder on the phone without a mobile screenshot', () => {
    const { scene, placeholder, createPlaceholder } = setup()
    scene.playIntro({ immediate: true })
    scene.setSlide({ ...ALPHA, mobileUrl: null }, { immediate: true })
    expect(shownSource(scene, 'phone-screen-base')).toBe(placeholder.source)
    expect(createPlaceholder).toHaveBeenCalledWith('Alpha')
  })

  it('cross-fades to the next screenshot instead of cutting', async () => {
    const { scene, loads } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    loads.get('/alpha.webp')?.resolve(screenshot())
    await flush()
    scene.setSlide({ ...BETA, devices: 'laptop+phone' }, { immediate: false })
    const beta = screenshot()
    loads.get('/beta.webp')?.resolve(beta)
    await flush()
    scene.update(0)
    expect(shownSource(scene, 'laptop-screen-top')).toBe(beta.source)
    runFor(scene, 600)
    expect(shownSource(scene, 'laptop-screen-base')).toBe(beta.source)
  })

  it('keeps the lid closed and the phone away until the intro plays', () => {
    const { scene } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    runFor(scene, 1000)
    expect(object<Group>(scene, 'laptop-lid').rotation.x).toBe(LID_CLOSED)
    expect(object<Group>(scene, 'phone').visible).toBe(false)
  })

  it('opens the lid on intro and then settles', () => {
    const { scene } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    scene.playIntro({ immediate: false })
    expect(runFor(scene, 3000)).toBe(false)
    expect(object<Group>(scene, 'laptop-lid').rotation.x).toBeCloseTo(LID_OPEN, 2)
    expect(object<Group>(scene, 'phone').visible).toBe(true)
  })

  it('jumps straight to the end state when the intro is immediate', () => {
    const { scene } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    scene.playIntro({ immediate: true })
    scene.update(0)
    expect(object<Group>(scene, 'laptop-lid').rotation.x).toBeCloseTo(LID_OPEN)
    expect(object<Group>(scene, 'phone').visible).toBe(true)
    expect(object<Group>(scene, 'phone').position.y).toBeCloseTo(0)
  })

  it("shows only the pair's two devices", () => {
    const { scene } = setup()
    scene.playIntro({ immediate: true })
    scene.setSlide({ ...ALPHA, devices: 'pc+phone' }, { immediate: true })
    scene.update(0)
    const visible = ['laptop', 'pc', 'tablet', 'phone'].filter((name) => object<Group>(scene, name).visible)
    expect(visible).toEqual(['pc', 'phone'])
  })

  it('swaps the phone for a tablet at once, with no new motion', () => {
    const { scene } = setup()
    scene.playIntro({ immediate: true })
    scene.setSlide(ALPHA, { immediate: true })
    scene.setSlide(BETA, { immediate: false })
    scene.update(0)
    expect(object<Group>(scene, 'phone').visible).toBe(false)
    expect(object<Group>(scene, 'tablet').visible).toBe(true)
    expect(object<Group>(scene, 'tablet').position.y).toBeCloseTo(0)
  })

  it('moves the tablet to centre stage when it becomes the main device', () => {
    const { scene } = setup()
    scene.playIntro({ immediate: true })
    scene.setSlide(BETA, { immediate: true })
    scene.setSlide({ ...BETA, id: 'gamma', devices: 'tablet+phone' }, { immediate: false })
    const tablet = object<Group>(scene, 'tablet')
    const spot = PAIR_LAYOUT['tablet+phone'].main
    expect(tablet.position.x).toBeCloseTo(spot.x)
    expect(tablet.position.z).toBeCloseTo(spot.z)
    expect(tablet.scale.x).toBeCloseTo(spot.scale)
    scene.update(0)
    expect(tablet.position.x).toBeCloseTo(spot.x)
  })

  it('keeps the companion away until the intro, whatever the pair', () => {
    const { scene } = setup()
    scene.setSlide({ ...ALPHA, devices: 'pc+phone' }, { immediate: true })
    runFor(scene, 1000)
    expect(object<Group>(scene, 'pc').visible).toBe(true)
    expect(object<Group>(scene, 'phone').visible).toBe(false)
  })

  it('tweens the finish on every device', () => {
    const { scene } = setup()
    scene.setSlide({ ...ALPHA, devices: 'pc+phone' }, { immediate: true })
    scene.setSlide({ ...ALPHA, id: 'gamma', devices: 'pc+phone', finish: 'black' }, { immediate: false })
    runFor(scene, 600)
    const body = object<Mesh<never, MeshPhysicalMaterial>>(scene, 'pc-body').material
    expect(body.color.getHexString()).toBe(FINISHES.black.body.slice(1))
  })

  it('tweens to the new finish', () => {
    const { scene } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    scene.setSlide({ ...ALPHA, id: 'gamma', finish: 'black' }, { immediate: false })
    runFor(scene, 600)
    const body = object<Mesh<never, MeshPhysicalMaterial>>(scene, 'laptop-base').material
    expect(body.color.getHexString()).toBe(FINISHES.black.body.slice(1))
  })

  it('leans toward the pointer', () => {
    const { scene } = setup()
    const rig = object<Group>(scene, 'rig')
    const resting = rig.rotation.y
    scene.setPointer(0.5, 0)
    runFor(scene, 1000)
    expect(rig.rotation.y).toBeGreaterThan(resting + 0.1)
  })

  it('mirrors a mirrored slide: the companion stands on the left and the rig turns the other way', () => {
    const { scene } = setup()
    scene.playIntro({ immediate: true })
    scene.setSlide(ALPHA, { immediate: true })
    scene.update(0)
    const rig = object<Group>(scene, 'rig')
    const plainTurn = rig.rotation.y
    const plainPhoneX = object<Group>(scene, 'phone').position.x

    scene.setSlide({ ...ALPHA, id: 'alpha-mirrored', mirrored: true }, { immediate: true })
    scene.update(0)

    expect(object<Group>(scene, 'phone').position.x).toBeCloseTo(-plainPhoneX)
    expect(object<Group>(scene, 'laptop').position.x).toBeCloseTo(layoutFor('laptop+phone', true).main.x)
    expect(rig.rotation.y).toBeCloseTo(-plainTurn)
    expect(rig.position.x).toBeGreaterThan(0)
    expect(object<Group>(scene, 'phone').scale.x).toBeGreaterThan(0)
  })

  it("prefetches the tablet's screenshot of nearby slides", () => {
    const { scene, loadTexture } = setup()
    scene.prefetch([{ ...BETA, tabletUrl: '/beta-tablet.webp' }])
    expect(loadTexture).toHaveBeenCalledWith('/beta-tablet.webp')
    expect(loadTexture).toHaveBeenCalledWith('/beta.webp')
  })

  it('prefetches the screenshots of nearby slides', () => {
    const { scene, loadTexture } = setup()
    scene.prefetch([BETA, ALPHA])
    expect(loadTexture).toHaveBeenCalledWith('/beta.webp')
    expect(loadTexture).toHaveBeenCalledWith('/alpha-mobile.webp')
  })

  // A canvas still 0x0 draws nothing, so without this its first frame at full
  // size waited ~180 ms for the shaders to link, in the middle of a scroll.
  it('compiles every shader in the background before the first frame needs it', async () => {
    const { scene } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    await scene.warm()
    const renderer = control.renderers[0]
    expect(renderer.compileAsync).toHaveBeenCalledTimes(1)
    expect(renderer.compileAsync.mock.calls[0][0]).toBe(scene.scene)
    expect(renderer.render).not.toHaveBeenCalled()
  })

  it('ignores a warm-up that fails, since the first frame compiles anyway', async () => {
    control.failCompile = true
    const { scene } = setup()
    await expect(scene.warm()).resolves.toBeUndefined()
  })

  it('disposes the renderer and the textures it loaded', async () => {
    const { scene, loads } = setup()
    scene.setSlide(ALPHA, { immediate: true })
    const alpha = screenshot()
    loads.get('/alpha.webp')?.resolve(alpha)
    await flush()
    scene.dispose()
    expect(control.renderers[0].dispose).toHaveBeenCalled()
    expect(alpha.dispose).toHaveBeenCalled()
  })
})
