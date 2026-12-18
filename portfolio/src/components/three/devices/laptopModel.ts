import { CylinderGeometry, Group, Mesh, PlaneGeometry, type BufferGeometry } from 'three'
import type { DeviceMaterials } from './deviceMaterials'
import { createKeys, type KeyLayout } from './keyboard'
import { createRoundedPlane, createRoundedSlab } from './roundedRect'
import { createScreenLayers, type ScreenLayers } from './screenLayers'

/** World units; the laptop's base sits on y = 0, centred on x and z. */
const LAPTOP = {
  width: 3,
  depth: 2.05,
  baseThickness: 0.075,
  lidHeight: 2,
  lidThickness: 0.05,
  screenWidth: 2.72,
  screenHeight: 1.7,
} as const

/** Lid angles about its hinge: folded onto the keyboard, and tipped slightly back. */
export const LID_CLOSED = Math.PI / 2
export const LID_OPEN = -0.2

export interface LaptopModel {
  readonly group: Group
  /** Pivot at the hinge; rotate its x to open and close the lid. */
  readonly lid: Group
  readonly screen: ScreenLayers
  readonly screenAspect: number
  dispose(): void
}

const CORNER_RADIUS = 0.14
const KEYS: KeyLayout = {
  pitchX: 0.185,
  pitchZ: 0.17,
  gap: 0.03,
  height: 0.012,
  baseY: LAPTOP.baseThickness,
  startZ: -0.82,
  functionRowDepth: 0.6,
}
// The bottom bezel is a little taller than the top one, as on real laptops.
const SCREEN_LIFT = 0.04

function createBase(materials: DeviceMaterials, track: <T extends BufferGeometry>(g: T) => T): Mesh[] {
  const base = track(createRoundedSlab(LAPTOP.width, LAPTOP.depth, CORNER_RADIUS, LAPTOP.baseThickness))
  base.rotateX(-Math.PI / 2) // lie flat: the slab's front face becomes the deck
  base.translate(0, LAPTOP.baseThickness, 0)

  const pad = track(createRoundedPlane(1.15, 0.66, 0.06))
  pad.rotateX(-Math.PI / 2)
  pad.translate(0, LAPTOP.baseThickness + 0.001, 0.62)

  const hinge = track(new CylinderGeometry(0.035, 0.035, LAPTOP.width * 0.8, 16))
  hinge.rotateZ(Math.PI / 2)
  hinge.translate(0, LAPTOP.baseThickness, -LAPTOP.depth / 2)

  const baseMesh = new Mesh(base, materials.body)
  baseMesh.name = 'laptop-base'
  return [baseMesh, new Mesh(pad, materials.pad), new Mesh(hinge, materials.trim)]
}

function createLid(materials: DeviceMaterials, track: <T extends BufferGeometry>(g: T) => T) {
  const lid = new Group()
  lid.name = 'laptop-lid'
  lid.position.set(0, LAPTOP.baseThickness, -LAPTOP.depth / 2)
  lid.rotation.x = LID_CLOSED

  const shell = track(createRoundedSlab(LAPTOP.width, LAPTOP.lidHeight, CORNER_RADIUS, LAPTOP.lidThickness))
  shell.translate(0, LAPTOP.lidHeight / 2, 0)

  const glass = track(createRoundedPlane(LAPTOP.width - 0.04, LAPTOP.lidHeight - 0.04, CORNER_RADIUS - 0.02))
  glass.translate(0, LAPTOP.lidHeight / 2, 0.001)

  const screen = createScreenLayers(track(new PlaneGeometry(LAPTOP.screenWidth, LAPTOP.screenHeight)), 'laptop-screen')
  screen.group.position.set(0, LAPTOP.lidHeight / 2 + SCREEN_LIFT, 0.002)

  lid.add(new Mesh(shell, materials.body), new Mesh(glass, materials.glass), screen.group)
  return { lid, screen }
}

/** A laptop built from rounded slabs, with the lid closed. */
export function createLaptop(materials: DeviceMaterials): LaptopModel {
  const geometries: BufferGeometry[] = []
  const track = <T extends BufferGeometry>(geometry: T): T => {
    geometries.push(geometry)
    return geometry
  }

  const group = new Group()
  group.name = 'laptop'
  const keys = createKeys(materials.keys, KEYS)
  geometries.push(keys.geometry)
  const { lid, screen } = createLid(materials, track)
  group.add(...createBase(materials, track), keys, lid)

  return {
    group,
    lid,
    screen,
    screenAspect: LAPTOP.screenWidth / LAPTOP.screenHeight,
    dispose() {
      for (const geometry of geometries) geometry.dispose()
      keys.dispose()
      screen.dispose()
    },
  }
}
