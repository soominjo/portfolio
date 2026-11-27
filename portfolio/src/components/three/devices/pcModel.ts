import { Group, Mesh, PlaneGeometry } from 'three'
import type { DeviceMaterials } from './deviceMaterials'
import { createGeometryTracker, type DeviceModel, type GeometryTracker } from './deviceModel'
import { createKeys, keyRowsDepth, type KeyLayout } from './keyboard'
import { createRoundedPlane, createRoundedSlab } from './roundedRect'
import { createScreenLayers } from './screenLayers'

/**
 * World units; the stand sits on y = 0, centred on x, the screen facing +z.
 * The screen is the laptop's size and shape (16:10), so a screenshot is
 * cropped the same way on both.
 */
const PANEL = {
  width: 2.88,
  depth: 0.045,
  screenWidth: 2.72,
  screenHeight: 1.7,
  /** The coloured strip under the glass, as on all-in-ones. */
  chin: 0.26,
  /** Glass above and below the screen. */
  bezelY: 0.065,
  /** How far the glass stops short of the panel's sides and top. */
  glassInset: 0.03,
  /** Height of the panel's bottom edge above the desk. */
  lift: 0.28,
  /** The front face's distance behind the stand's centre. */
  z: -0.25,
  /** Tipped back a touch, like an all-in-one on its stand. */
  tilt: 0.06,
} as const
const PANEL_HEIGHT = PANEL.chin + PANEL.screenHeight + 2 * PANEL.bezelY + PANEL.glassInset
const CORNER_RADIUS = 0.1
// A bent aluminium plate: a foot on the desk and a neck up to the panel's back.
const STAND = { footWidth: 1.0, footDepth: 0.8, footZ: -0.15, thickness: 0.03, neckWidth: 0.85, neckReach: 0.95 } as const
const KEYBOARD = { width: 1.5, depth: 0.56, thickness: 0.03, z: 0.75 } as const
const KEY_SIZES: Omit<KeyLayout, 'startZ'> = {
  pitchX: 0.1,
  pitchZ: 0.085,
  gap: 0.016,
  height: 0.008,
  baseY: KEYBOARD.thickness,
  functionRowDepth: 0.6,
}
// The rows are centred on the keyboard.
const KEYS: KeyLayout = { ...KEY_SIZES, startZ: -keyRowsDepth(KEY_SIZES) / 2 }

function createPanel(materials: DeviceMaterials, track: GeometryTracker['track']) {
  const panel = new Group()
  panel.name = 'pc-panel'
  panel.position.set(0, PANEL.lift, PANEL.z)
  panel.rotation.x = -PANEL.tilt

  const body = track(createRoundedSlab(PANEL.width, PANEL_HEIGHT, CORNER_RADIUS, PANEL.depth))
  body.translate(0, PANEL_HEIGHT / 2, 0)

  // The glass covers everything above the chin, inset so its corners stay
  // inside the panel's rounded ones.
  const glassHeight = PANEL_HEIGHT - PANEL.chin - PANEL.glassInset
  const glass = track(createRoundedPlane(PANEL.width - 2 * PANEL.glassInset, glassHeight, CORNER_RADIUS - PANEL.glassInset))
  glass.translate(0, PANEL.chin + glassHeight / 2, 0.0008)

  const screen = createScreenLayers(track(new PlaneGeometry(PANEL.screenWidth, PANEL.screenHeight)), 'pc-screen')
  screen.group.position.set(0, PANEL.chin + PANEL.bezelY + PANEL.screenHeight / 2, 0.0016)

  const bodyMesh = new Mesh(body, materials.body)
  bodyMesh.name = 'pc-body'
  panel.add(bodyMesh, new Mesh(glass, materials.glass), screen.group)
  return { panel, screen }
}

function createStand(materials: DeviceMaterials, track: GeometryTracker['track']): Mesh[] {
  const foot = track(createRoundedSlab(STAND.footWidth, STAND.footDepth, 0.12, STAND.thickness))
  foot.rotateX(-Math.PI / 2) // lie flat: the slab's front face becomes the top
  foot.translate(0, STAND.thickness, STAND.footZ)

  // The neck rises from the back of the foot to the panel's back, `neckReach` up the panel.
  const backY = PANEL.lift + STAND.neckReach * Math.cos(PANEL.tilt) - PANEL.depth * Math.sin(PANEL.tilt)
  const backZ = PANEL.z - STAND.neckReach * Math.sin(PANEL.tilt) - PANEL.depth * Math.cos(PANEL.tilt)
  const neckFootZ = STAND.footZ - STAND.footDepth / 2 + 0.05
  const rise = backY - STAND.thickness
  const length = Math.hypot(rise, backZ - neckFootZ)
  const neck = track(createRoundedSlab(STAND.neckWidth, length, 0.06, STAND.thickness))
  neck.translate(0, length / 2, 0)
  neck.rotateX(Math.atan2(backZ - neckFootZ, rise))
  neck.translate(0, STAND.thickness, neckFootZ)

  return [new Mesh(foot, materials.body), new Mesh(neck, materials.body)]
}

function createKeyboard(materials: DeviceMaterials, track: GeometryTracker['track']) {
  const keyboard = new Group()
  keyboard.name = 'pc-keyboard'
  keyboard.position.z = KEYBOARD.z

  const base = track(createRoundedSlab(KEYBOARD.width, KEYBOARD.depth, 0.05, KEYBOARD.thickness))
  base.rotateX(-Math.PI / 2)
  base.translate(0, KEYBOARD.thickness, 0)

  const keys = createKeys(materials.keys, KEYS)
  track(keys.geometry)
  keyboard.add(new Mesh(base, materials.body), keys)
  return { keyboard, keys }
}

/** An all-in-one desktop: a slim panel with a chin, on a bent-plate stand, with a keyboard in front. */
export function createPc(materials: DeviceMaterials): DeviceModel {
  const geometry = createGeometryTracker()
  const { panel, screen } = createPanel(materials, geometry.track)
  const { keyboard, keys } = createKeyboard(materials, geometry.track)

  const group = new Group()
  group.name = 'pc'
  group.add(panel, ...createStand(materials, geometry.track), keyboard)

  return {
    group,
    screen,
    screenAspect: PANEL.screenWidth / PANEL.screenHeight,
    dispose() {
      geometry.disposeAll()
      keys.dispose()
      screen.dispose()
    },
  }
}
