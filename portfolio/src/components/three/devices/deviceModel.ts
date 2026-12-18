import type { BufferGeometry, Group } from 'three'
import type { ScreenLayers } from './screenLayers'

/** One device in the showcase: its meshes, its screen, and the screen's width over height. */
export interface DeviceModel {
  readonly group: Group
  readonly screen: ScreenLayers
  readonly screenAspect: number
  dispose(): void
}

/** Collects the geometry a model builds, so `dispose` can free all of it. */
export interface GeometryTracker {
  track<T extends BufferGeometry>(geometry: T): T
  disposeAll(): void
}

export function createGeometryTracker(): GeometryTracker {
  const geometries: BufferGeometry[] = []
  return {
    track(geometry) {
      geometries.push(geometry)
      return geometry
    },
    disposeAll() {
      for (const geometry of geometries) geometry.dispose()
    },
  }
}
