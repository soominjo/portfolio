// Adapted from https://github.com/HamishMW/portfolio (MIT, Copyright (c) 2020 Hamish Williams). See THIRD_PARTY_NOTICES.md.
import type { DevicePair } from '../../../../../shared/types/project'
import { applyFinish, type DeviceMaterials } from './deviceMaterials'
import { PAIR_DEVICES } from './devicePairs'
import type { DevicePose, DeviceRig } from './deviceRig'
import type { DeviceSlide } from './deviceTypes'
import { FINISHES, type FinishSpec } from './finishes'
import { LID_CLOSED, LID_OPEN } from './laptopModel'
import { clamp01, easeInOutCubic, isSettled, stepSpring, type SpringConfig, type SpringState } from './motionMath'
import { layoutFor, PAIR_LAYOUT } from './pairLayout'

/** Springs and tweens for the devices: the intro, the finish and the cursor lean. */
export interface DeviceMotion {
  /** Shows the slide's pair at once; the finish tweens unless `immediate`. */
  setSlide(slide: DeviceSlide, immediate: boolean): void
  playIntro(immediate: boolean): void
  /** Pointer position across the window, each axis -0.5..0.5. */
  setPointer(x: number, y: number): void
  /** Advances everything to `nowMs` and poses the rig; true while anything moves. */
  update(nowMs: number): boolean
}

type SpringKey = 'lid' | 'companion' | 'mainX' | 'leanX' | 'leanY'
type MotionState = Readonly<Record<SpringKey, SpringState>>
type MotionTargets = Readonly<Record<SpringKey, number>>

const SPRING_KEYS: readonly SpringKey[] = ['lid', 'companion', 'mainX', 'leanX', 'leanY']
// Hamish's values: the lid swings open at 80/20, his phone springs up at
// 60/20 (here, whichever companion device the pair has), and the cursor lean
// follows at 40/20 with mass 1.4.
const SPRINGS: Readonly<Record<SpringKey, SpringConfig>> = {
  lid: { stiffness: 80, damping: 20, mass: 1 },
  companion: { stiffness: 60, damping: 20, mass: 1 },
  mainX: { stiffness: 120, damping: 24, mass: 1 },
  leanX: { stiffness: 40, damping: 20, mass: 1.4 },
  leanY: { stiffness: 40, damping: 20, mass: 1.4 },
}
const LID_DELAY_MS = 200
const COMPANION_DELAY_MS = 450
const LEAN_RANGE = { x: 0.2, y: 0.35 } as const
const FINISH_MS = 450
const FIRST_PAIR: DevicePair = 'laptop+phone'

function rest(value: number): SpringState {
  return { value, velocity: 0 }
}

function stepAll(state: MotionState, targets: MotionTargets, dt: number): MotionState {
  return {
    lid: stepSpring(state.lid, targets.lid, SPRINGS.lid, dt),
    companion: stepSpring(state.companion, targets.companion, SPRINGS.companion, dt),
    mainX: stepSpring(state.mainX, targets.mainX, SPRINGS.mainX, dt),
    leanX: stepSpring(state.leanX, targets.leanX, SPRINGS.leanX, dt),
    leanY: stepSpring(state.leanY, targets.leanY, SPRINGS.leanY, dt),
  }
}

function readFinish(materials: DeviceMaterials): FinishSpec {
  return {
    body: `#${materials.body.color.getHexString()}`,
    metalness: materials.body.metalness,
    roughness: materials.body.roughness,
    keys: `#${materials.keys.color.getHexString()}`,
  }
}

function poseOf(state: MotionState): DevicePose {
  return {
    lidAngle: state.lid.value,
    mainX: state.mainX.value,
    companionPresence: state.companion.value,
    leanX: state.leanX.value,
    leanY: state.leanY.value,
  }
}

function sameMain(a: DeviceSlide | null, b: DeviceSlide): boolean {
  return a !== null && PAIR_DEVICES[a.devices].main === PAIR_DEVICES[b.devices].main && Boolean(a.mirrored) === Boolean(b.mirrored)
}

/**
 * Switching projects keeps today's mechanism and adds no motion of its own:
 * the new pair stands in place at once, the laptop slides when it stays but
 * its spot moves, and the finish tweens. The companion springs up only in the intro.
 */
export function createDeviceMotion(rig: DeviceRig): DeviceMotion {
  let state: MotionState = {
    lid: rest(LID_CLOSED),
    companion: rest(0),
    mainX: rest(PAIR_LAYOUT[FIRST_PAIR].main.x),
    leanX: rest(0),
    leanY: rest(0),
  }
  let slide: DeviceSlide | null = null
  let pointer = { x: 0, y: 0 }
  let introStart: number | null = null
  let introPending = false
  let lastNow: number | null = null
  let finish: { from: FinishSpec; to: FinishSpec; start: number | null } | null = null

  const reached = (now: number, delay: number) => introStart !== null && now - introStart >= delay
  const pair = () => slide?.devices ?? FIRST_PAIR

  const targetsAt = (now: number): MotionTargets => ({
    lid: reached(now, LID_DELAY_MS) ? LID_OPEN : LID_CLOSED,
    companion: reached(now, COMPANION_DELAY_MS) ? 1 : 0,
    mainX: layoutFor(pair(), Boolean(slide?.mirrored)).main.x,
    leanX: pointer.y * LEAN_RANGE.x,
    leanY: pointer.x * LEAN_RANGE.y,
  })

  const stepFinish = (now: number): boolean => {
    if (!finish) return false
    finish.start ??= now
    const t = clamp01((now - finish.start) / FINISH_MS)
    applyFinish(rig.materials, finish.from, finish.to, easeInOutCubic(t))
    if (t >= 1) finish = null
    return finish !== null
  }

  return {
    setSlide(next, immediate) {
      const finishChanged = slide?.finish !== next.finish
      const keepsMain = sameMain(slide, next)
      slide = next
      // A main device that changes appears in its spot; one that stays slides there.
      if (immediate || !keepsMain) state = { ...state, mainX: rest(layoutFor(next.devices, Boolean(next.mirrored)).main.x) }
      if (immediate) {
        state = { ...state, companion: introStart === null ? state.companion : rest(1) }
        applyFinish(rig.materials, FINISHES[next.finish], FINISHES[next.finish], 1)
        finish = null
      } else if (finishChanged) {
        finish = { from: readFinish(rig.materials), to: FINISHES[next.finish], start: null }
      }
      rig.setPair(next.devices, Boolean(next.mirrored))
      rig.applyPose(poseOf(state))
    },
    playIntro(immediate) {
      if (introStart !== null || introPending) return
      if (!immediate) {
        introPending = true
        return
      }
      introStart = Number.NEGATIVE_INFINITY
      state = { ...state, lid: rest(LID_OPEN), companion: rest(1) }
      rig.applyPose(poseOf(state))
    },
    setPointer(x, y) {
      pointer = { x, y }
    },
    update(nowMs) {
      const dt = lastNow === null ? 0 : (nowMs - lastNow) / 1000
      lastNow = nowMs
      if (introPending) {
        introStart = nowMs
        introPending = false
      }
      const targets = targetsAt(nowMs)
      state = stepAll(state, targets, dt)
      const finishing = stepFinish(nowMs)
      rig.applyPose(poseOf(state))
      const waitingOnIntro = introStart !== null && nowMs - introStart < COMPANION_DELAY_MS
      return finishing || waitingOnIntro || SPRING_KEYS.some((key) => !isSettled(state[key], targets[key]))
    },
  }
}
