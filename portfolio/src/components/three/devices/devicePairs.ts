import type { DevicePair } from '../../../../../shared/types/project'
import type { DeviceKind } from './deviceTypes'

/** The roles in a pair: the main device, and the one that stands beside it. */
export interface PairDevices {
  readonly main: DeviceKind
  readonly companion: DeviceKind
}

export const PAIR_DEVICES: Readonly<Record<DevicePair, PairDevices>> = {
  'laptop+phone': { main: 'laptop', companion: 'phone' },
  'laptop+tablet': { main: 'laptop', companion: 'tablet' },
  'pc+phone': { main: 'pc', companion: 'phone' },
  'tablet+phone': { main: 'tablet', companion: 'phone' },
}

/** Whether `pair` shows `kind`, in either role. */
export function pairHas(pair: DevicePair, kind: DeviceKind): boolean {
  const { main, companion } = PAIR_DEVICES[pair]
  return main === kind || companion === kind
}

// "PC" reads as two letters to a screen reader; "desktop" says what it is.
const SPOKEN: Readonly<Record<DeviceKind, string>> = {
  laptop: 'a laptop',
  pc: 'a desktop',
  tablet: 'a tablet',
  phone: 'a phone',
}

/** The pair in words, for alt text: "a laptop and a phone". */
export function describePair(pair: DevicePair): string {
  const { main, companion } = PAIR_DEVICES[pair]
  return `${SPOKEN[main]} and ${SPOKEN[companion]}`
}
