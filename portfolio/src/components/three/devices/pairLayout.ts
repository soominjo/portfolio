import type { DevicePair } from '../../../../../shared/types/project'

/** Where a device stands inside the rig, before the rig's own turn. */
export interface Spot {
  readonly x: number
  readonly z: number
  /** Extra turn about the vertical axis, in radians. */
  readonly turnY: number
  readonly scale: number
}

export interface PairLayout {
  readonly main: Spot
  readonly companion: Spot
}

// Today's laptop and phone spots. Every pair fills the same composition box
// as these two (framing.ts), so the camera and the backdrops stay put.
const MAIN: Spot = { x: -0.45, z: 0, turnY: 0, scale: 1 }
const PHONE: Spot = { x: 1.95, z: 0.6, turnY: -0.25, scale: 1 }

export const PAIR_LAYOUT: Readonly<Record<DevicePair, PairLayout>> = {
  'laptop+phone': { main: MAIN, companion: PHONE },
  // The widest pair: a smaller tablet stands beside the laptop, which steps left.
  'laptop+tablet': {
    main: { x: -0.64, z: 0, turnY: 0, scale: 0.92 },
    companion: { x: 1.52, z: 0.6, turnY: -0.25, scale: 0.55 },
  },
  'pc+phone': { main: { x: -0.8, z: 0, turnY: 0, scale: 1 }, companion: PHONE },
  'tablet+phone': { main: { x: -0.7, z: 0, turnY: 0, scale: 1.1 }, companion: PHONE },
}
