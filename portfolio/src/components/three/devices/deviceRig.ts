import { Group, type Scene } from 'three'
import type { DevicePair } from '../../../../../shared/types/project'
import { createDeviceMaterials, disposeDeviceMaterials, type DeviceMaterials } from './deviceMaterials'
import type { DeviceModel } from './deviceModel'
import { PAIR_DEVICES } from './devicePairs'
import type { DeviceKind } from './deviceTypes'
import { FINISHES } from './finishes'
import { createLaptop } from './laptopModel'
import { clamp01, lerp } from './motionMath'
import { layoutFor, type Spot } from './pairLayout'
import { createPc } from './pcModel'
import { createPhone } from './phoneModel'
import { createShadow, type Shadow } from './sceneSetup'
import { createShadowTexture } from './shadowTexture'
import { createTablet } from './tabletModel'

/** The whole composition turns a little to the left, like a product shot. */
const RIG_TURN_Y = -0.32
const RIG_OFFSET_X = -0.15
// Where the companion waits, below and slightly smaller, until the intro.
const COMPANION_AWAY = { y: -0.9, scale: 0.85 } as const
const DEVICE_KINDS: readonly DeviceKind[] = ['laptop', 'pc', 'tablet', 'phone']
const FIRST_PAIR: DevicePair = 'laptop+phone'
// A soft contact shadow under each device at scale 1, and how far it sits in z from the device's spot.
const SHADOWS: Readonly<Record<DeviceKind, { width: number; depth: number; opacity: number; z: number }>> = {
  laptop: { width: 4.6, depth: 3.4, opacity: 0.55, z: -0.15 },
  pc: { width: 3.8, depth: 2.8, opacity: 0.5, z: 0.15 },
  tablet: { width: 3.8, depth: 1.8, opacity: 0.5, z: -0.12 },
  phone: { width: 1.4, depth: 0.8, opacity: 0.5, z: 0 },
}

// A device floating above the ground casts a fainter shadow: this much fainter per world unit of lift.
const SHADOW_FADE_PER_LIFT = 4

/** How far the idle float has moved one device from its spot. */
export interface FloatOffset {
  /** Up from the ground, in world units. */
  readonly lift: number
  /** About the vertical axis, in radians. */
  readonly turn: number
}

/** The idle float's offsets for the pair's two devices. */
export interface DeviceFloat {
  readonly main: FloatOffset
  readonly companion: FloatOffset
}

const NO_OFFSET: FloatOffset = { lift: 0, turn: 0 }
const AT_REST: DeviceFloat = { main: NO_OFFSET, companion: NO_OFFSET }

/** Everything the animation decides each frame. */
export interface DevicePose {
  readonly lidAngle: number
  /** The main device's x, so the laptop can slide between its spots. */
  readonly mainX: number
  /** 0 = the companion is away below, 1 = standing in its spot. */
  readonly companionPresence: number
  readonly leanX: number
  readonly leanY: number
  /** The idle float; without it the devices stand in their spots. */
  readonly float?: DeviceFloat
}

export interface DeviceRig {
  readonly materials: DeviceMaterials
  readonly models: Readonly<Record<DeviceKind, DeviceModel>>
  /** Stands the pair's two devices in their spots at once and hides the others; mirrored puts the companion on the left. */
  setPair(pair: DevicePair, mirrored?: boolean): void
  applyPose(pose: DevicePose): void
  dispose(): void
}

/** How strong a device's contact shadow is while it floats `lift` above the ground, 0..1. */
function shadowUnder(lift: number): number {
  return clamp01(1 - Math.max(lift, 0) * SHADOW_FADE_PER_LIFT)
}

function eachKind<T>(make: (kind: DeviceKind) => T): Record<DeviceKind, T> {
  return Object.fromEntries(DEVICE_KINDS.map((kind) => [kind, make(kind)])) as Record<DeviceKind, T>
}

/**
 * Builds all four devices (sharing one set of materials, so a finish
 * recolours every one) and their shadows inside a group named `rig`, added
 * to `scene`. The laptop and phone show until `setPair` picks a pair.
 */
export function createDeviceRig(scene: Scene): DeviceRig {
  const materials = createDeviceMaterials(FINISHES.silver)
  const laptop = createLaptop(materials)
  const models: Record<DeviceKind, DeviceModel> = {
    laptop,
    pc: createPc(materials),
    tablet: createTablet(materials),
    phone: createPhone(materials),
  }
  const shadowTexture = createShadowTexture()
  const shadows: Record<DeviceKind, Shadow> = eachKind((kind) => {
    const { width, depth, opacity } = SHADOWS[kind]
    const shadow = createShadow(shadowTexture, width, depth, opacity)
    shadow.mesh.name = `${kind}-shadow`
    return shadow
  })

  const rig = new Group()
  rig.name = 'rig'
  rig.position.x = RIG_OFFSET_X
  rig.rotation.y = RIG_TURN_Y
  for (const kind of DEVICE_KINDS) rig.add(models[kind].group, shadows[kind].mesh)
  scene.add(rig)

  // The shadow stays on the ground while the device rises, so it isn't the device's child.
  const place = (kind: DeviceKind, spot: Spot) => {
    const { group } = models[kind]
    group.position.set(spot.x, 0, spot.z)
    group.rotation.y = spot.turnY
    group.scale.setScalar(spot.scale)
    const shadow = shadows[kind].mesh
    shadow.position.set(spot.x, shadow.position.y, spot.z + SHADOWS[kind].z * spot.scale)
    shadow.rotation.y = spot.turnY
    shadow.scale.setScalar(spot.scale)
  }

  let pair = FIRST_PAIR
  let mirrored = false
  // A mirrored pair turns, and sits off centre, the other way.
  const turnY = () => (mirrored ? -RIG_TURN_Y : RIG_TURN_Y)

  const setPair = (next: DevicePair, nextMirrored = false) => {
    pair = next
    mirrored = nextMirrored
    const { main, companion } = PAIR_DEVICES[next]
    for (const kind of DEVICE_KINDS) {
      const shown = kind === main || kind === companion
      models[kind].group.visible = shown
      shadows[kind].mesh.visible = shown
      shadows[kind].setStrength(1)
    }
    const layout = layoutFor(next, mirrored)
    place(main, layout.main)
    place(companion, layout.companion)
    rig.position.x = mirrored ? -RIG_OFFSET_X : RIG_OFFSET_X
    rig.rotation.y = turnY()
  }
  setPair(FIRST_PAIR)

  return {
    materials,
    models,
    setPair,
    applyPose(pose) {
      const { main, companion } = PAIR_DEVICES[pair]
      const layout = layoutFor(pair, mirrored)
      const float = pose.float ?? AT_REST
      laptop.lid.rotation.x = pose.lidAngle
      // The shadows stay on the ground: they turn with their device and fade a little as it rises.
      const mainTurn = layout.main.turnY + float.main.turn
      models[main].group.position.x = pose.mainX
      models[main].group.position.y = float.main.lift
      models[main].group.rotation.y = mainTurn
      shadows[main].mesh.position.x = pose.mainX
      shadows[main].mesh.rotation.y = mainTurn
      shadows[main].setStrength(shadowUnder(float.main.lift))
      const presence = clamp01(pose.companionPresence)
      const companionTurn = layout.companion.turnY + float.companion.turn
      const { group } = models[companion]
      group.position.y = lerp(COMPANION_AWAY.y, 0, presence) + float.companion.lift
      group.rotation.y = companionTurn
      group.scale.setScalar(layout.companion.scale * lerp(COMPANION_AWAY.scale, 1, presence))
      group.visible = presence > 0.01
      shadows[companion].mesh.rotation.y = companionTurn
      shadows[companion].setStrength(presence * shadowUnder(float.companion.lift))
      rig.rotation.set(pose.leanX, turnY() + pose.leanY, 0)
    },
    dispose() {
      for (const kind of DEVICE_KINDS) {
        models[kind].dispose()
        shadows[kind].dispose()
      }
      shadowTexture.dispose()
      disposeDeviceMaterials(materials)
    },
  }
}
