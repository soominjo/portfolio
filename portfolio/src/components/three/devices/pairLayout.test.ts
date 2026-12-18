import { Box3, Matrix4, PerspectiveCamera, Scene, Vector3, type InstancedMesh, type Mesh, type Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import type { DevicePair } from '../../../../../shared/types/project'
import { PAIR_DEVICES } from './devicePairs'
import { createDeviceRig } from './deviceRig'
import { frameCamera } from './deviceScene'
import { COMPOSITION, FOV } from './framing'
import { LID_OPEN } from './laptopModel'
import { layoutFor, PAIR_LAYOUT } from './pairLayout'

const PAIRS = Object.keys(PAIR_LAYOUT) as DevicePair[]
// Phones held upright, tablets, laptops and wide desktop windows.
const ASPECTS = [0.6, 0.8, 1, 1.25, 1.533, 2, 2.5]
// Today's pair, which the user has seen: every pair should sit in the frame about as it does.
const REFERENCE: DevicePair = 'laptop+phone'
const COMPOSITION_ASPECT = COMPOSITION.width / COMPOSITION.height
// Today's pair reaches 0.94 of the way to the frame's edge; the cursor lean needs the rest.
const MAX_REACH = 0.96

interface Extent {
  readonly minX: number
  readonly maxX: number
  readonly minY: number
  readonly maxY: number
}

function shown(object: Object3D): boolean {
  for (let node: Object3D | null = object; node; node = node.parent) if (!node.visible) return false
  return true
}

/** A scene with `pair` at rest: lid open, the companion standing, no lean. */
function posedScene(pair: DevicePair) {
  const scene = new Scene()
  const rig = createDeviceRig(scene)
  rig.setPair(pair)
  rig.applyPose({ lidAngle: LID_OPEN, mainX: PAIR_LAYOUT[pair].main.x, companionPresence: 1, leanX: 0, leanY: 0 })
  scene.updateMatrixWorld(true)
  return { scene, rig }
}

/** Every world-space vertex of the devices on show, shadows left out. */
function forEachDeviceVertex(root: Object3D, visit: (point: Vector3) => void): void {
  const point = new Vector3()
  const instance = new Matrix4()
  root.traverse((child) => {
    const mesh = child as Mesh
    if (!mesh.isMesh || mesh.name.endsWith('-shadow') || !shown(mesh)) return
    const position = mesh.geometry.getAttribute('position')
    const instanced = (mesh as InstancedMesh).isInstancedMesh ? (mesh as InstancedMesh) : null
    for (let i = 0; i < (instanced?.count ?? 1); i++) {
      instanced?.getMatrixAt(i, instance)
      for (let v = 0; v < position.count; v++) {
        point.fromBufferAttribute(position, v)
        if (instanced) point.applyMatrix4(instance)
        visit(point.applyMatrix4(mesh.matrixWorld))
      }
    }
  })
}

const extents = new Map<string, Extent>()

/** Where the pair lands on a canvas of `aspect`, in normalised device coordinates (-1..1). */
function projectedExtent(pair: DevicePair, aspect: number): Extent {
  const key = `${pair}@${aspect}`
  const known = extents.get(key)
  if (known) return known
  const { scene } = posedScene(pair)
  const camera = new PerspectiveCamera(FOV, aspect, 0.1, 100)
  frameCamera(camera, aspect)
  camera.updateMatrixWorld()
  let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity]
  forEachDeviceVertex(scene, (point) => {
    point.project(camera)
    minX = Math.min(minX, point.x)
    maxX = Math.max(maxX, point.x)
    minY = Math.min(minY, point.y)
    maxY = Math.max(maxY, point.y)
  })
  const extent = { minX, maxX, minY, maxY }
  extents.set(key, extent)
  return extent
}

/** How much of the frame the pair fills along the side that limits it (narrow canvases: width). */
function fill(pair: DevicePair, aspect: number): number {
  const e = projectedExtent(pair, aspect)
  return aspect < COMPOSITION_ASPECT ? (e.maxX - e.minX) / 2 : (e.maxY - e.minY) / 2
}

function centre(pair: DevicePair, aspect: number): { x: number; y: number } {
  const e = projectedExtent(pair, aspect)
  return { x: (e.minX + e.maxX) / 2, y: (e.minY + e.maxY) / 2 }
}

describe('PAIR_LAYOUT', () => {
  it('lays out all four pairs', () => {
    expect(PAIRS.sort()).toEqual(['laptop+phone', 'laptop+tablet', 'pc+phone', 'tablet+phone'])
  })

  it.each(PAIRS)('fits %s inside the frame at every canvas shape', (pair) => {
    for (const aspect of ASPECTS) {
      const e = projectedExtent(pair, aspect)
      expect(Math.max(-e.minX, e.maxX), `${pair} across, at ${aspect}`).toBeLessThanOrEqual(MAX_REACH)
      expect(Math.max(-e.minY, e.maxY), `${pair} up and down, at ${aspect}`).toBeLessThanOrEqual(MAX_REACH)
    }
  })

  it.each(PAIRS)('fills the frame about as fully as the laptop and phone: %s', (pair) => {
    for (const aspect of ASPECTS) {
      expect(fill(pair, aspect), `${pair} at ${aspect}`).toBeGreaterThanOrEqual(0.88 * fill(REFERENCE, aspect))
    }
  })

  it.each(PAIRS)('centres %s where the backdrop expects the devices', (pair) => {
    for (const aspect of ASPECTS) {
      const [own, reference] = [centre(pair, aspect), centre(REFERENCE, aspect)]
      expect(Math.abs(own.x - reference.x), `${pair} across, at ${aspect}`).toBeLessThanOrEqual(0.1)
      expect(Math.abs(own.y - reference.y), `${pair} up and down, at ${aspect}`).toBeLessThanOrEqual(0.1)
    }
  })

  it.each(PAIRS)('keeps the two devices of %s apart', (pair) => {
    const { scene, rig } = posedScene(pair)
    const rigGroup = scene.getObjectByName('rig') as Object3D
    rigGroup.rotation.set(0, 0, 0)
    rigGroup.updateMatrixWorld(true)
    const { main, companion } = PAIR_DEVICES[pair]
    const mainBox = new Box3().setFromObject(rig.models[main].group, true)
    const companionBox = new Box3().setFromObject(rig.models[companion].group, true)
    expect(mainBox.intersectsBox(companionBox)).toBe(false)
  })
})

describe('layoutFor', () => {
  it.each(PAIRS)('gives %s its usual spots unless mirrored', (pair) => {
    expect(layoutFor(pair, false)).toEqual(PAIR_LAYOUT[pair])
  })

  it.each(PAIRS)('mirrors %s by moving and turning, never by scaling', (pair) => {
    const plain = PAIR_LAYOUT[pair]
    const mirrored = layoutFor(pair, true)
    for (const role of ['main', 'companion'] as const) {
      expect(mirrored[role].x).toBeCloseTo(-plain[role].x)
      expect(mirrored[role].turnY).toBeCloseTo(-plain[role].turnY)
      expect(mirrored[role].z).toBe(plain[role].z)
      expect(mirrored[role].scale).toBe(plain[role].scale)
    }
  })
})
