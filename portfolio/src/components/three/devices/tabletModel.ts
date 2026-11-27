import { BoxGeometry, Group, Mesh } from 'three'
import type { DeviceMaterials } from './deviceMaterials'
import { createGeometryTracker, type DeviceModel, type GeometryTracker } from './deviceModel'
import { createRoundedPlane, createRoundedSlab } from './roundedRect'
import { createScreenLayers } from './screenLayers'

/** World units; the stand sits on y = 0, centred on x, the screen facing +z. */
const TABLET = {
  width: 2.8,
  height: 2.1,
  depth: 0.055,
  screenWidth: 2.64,
  screenHeight: 1.98,
} as const
const CORNER_RADIUS = 0.13
const SCREEN_RADIUS = 0.05
/** Tipped back like the laptop's open lid. */
const TILT = 0.2
// A desk stand: a plate on the ground, a lip the tablet rests against, and a
// strut up to its back.
const STAND = {
  width: 1.1,
  depth: 0.55,
  thickness: 0.035,
  backZ: -0.42,
  lipHeight: 0.05,
  lipDepth: 0.05,
  strutWidth: 0.5,
  strutThickness: 0.03,
  /** How far up the tablet's back the strut meets it. */
  strutReach: 1.15,
  /** The strut's foot, in from the plate's back edge. */
  strutInset: 0.04,
} as const

function createSlate(materials: DeviceMaterials, track: GeometryTracker['track']) {
  const slate = new Group()
  slate.name = 'tablet-slate'
  slate.position.y = STAND.thickness
  slate.rotation.x = -TILT

  const centreY = TABLET.height / 2
  const body = track(createRoundedSlab(TABLET.width, TABLET.height, CORNER_RADIUS, TABLET.depth))
  body.translate(0, centreY, 0)

  const glass = track(createRoundedPlane(TABLET.width - 0.02, TABLET.height - 0.02, CORNER_RADIUS - 0.01))
  glass.translate(0, centreY, 0.0008)

  const screen = createScreenLayers(track(createRoundedPlane(TABLET.screenWidth, TABLET.screenHeight, SCREEN_RADIUS)), 'tablet-screen')
  screen.group.position.set(0, centreY, 0.0016)

  // The front camera sits on the long top bezel, as on tablets held sideways.
  const topBezel = (TABLET.height - TABLET.screenHeight) / 2
  const camera = track(createRoundedPlane(0.028, 0.028, 0.014))
  camera.translate(0, TABLET.height - topBezel / 2, 0.003)

  const bodyMesh = new Mesh(body, materials.body)
  bodyMesh.name = 'tablet-body'
  slate.add(bodyMesh, new Mesh(glass, materials.glass), screen.group, new Mesh(camera, materials.trim))
  return { slate, screen }
}

function createStand(materials: DeviceMaterials, track: GeometryTracker['track']): Mesh[] {
  const plate = track(createRoundedSlab(STAND.width, STAND.depth, 0.08, STAND.thickness))
  plate.rotateX(-Math.PI / 2) // lie flat: the slab's front face becomes the top
  plate.translate(0, STAND.thickness, STAND.backZ + STAND.depth / 2)

  const lip = track(new BoxGeometry(STAND.width, STAND.lipHeight, STAND.lipDepth))
  lip.translate(0, STAND.thickness + STAND.lipHeight / 2, STAND.lipDepth / 2 + 0.005)

  // The strut runs from its foot on the plate to the point on the tablet's
  // back `strutReach` up from the bottom edge.
  const backY = STAND.thickness + STAND.strutReach * Math.cos(TILT) - TABLET.depth * Math.sin(TILT)
  const backZ = -STAND.strutReach * Math.sin(TILT) - TABLET.depth * Math.cos(TILT)
  const footZ = STAND.backZ + STAND.strutInset
  const rise = backY - STAND.thickness
  const length = Math.hypot(rise, backZ - footZ)
  const strut = track(createRoundedSlab(STAND.strutWidth, length, 0.04, STAND.strutThickness))
  strut.translate(0, length / 2, 0)
  strut.rotateX(Math.atan2(backZ - footZ, rise))
  strut.translate(0, STAND.thickness, footZ)

  return [new Mesh(plate, materials.body), new Mesh(lip, materials.body), new Mesh(strut, materials.body)]
}

/** A tablet held sideways on a desk stand, tipped back like the laptop's lid. */
export function createTablet(materials: DeviceMaterials): DeviceModel {
  const geometry = createGeometryTracker()
  const { slate, screen } = createSlate(materials, geometry.track)

  const group = new Group()
  group.name = 'tablet'
  group.add(slate, ...createStand(materials, geometry.track))

  return {
    group,
    screen,
    screenAspect: TABLET.screenWidth / TABLET.screenHeight,
    dispose() {
      geometry.disposeAll()
      screen.dispose()
    },
  }
}
