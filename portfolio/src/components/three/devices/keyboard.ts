import { BoxGeometry, InstancedMesh, Matrix4, Quaternion, Vector3, type Material } from 'three'

// Key widths in key units: a short function row, four full rows, and a bottom
// row with a wide space bar. Every row spans 14 key widths.
const KEY_ROWS: readonly (readonly number[])[] = [
  Array(14).fill(1),
  Array(14).fill(1),
  Array(14).fill(1),
  Array(14).fill(1),
  Array(14).fill(1),
  [1, 1, 1, 1.25, 5.5, 1.25, 1, 1, 1],
]
const ROW_UNITS = 14

/** Where and how big the keys are, in world units. */
export interface KeyLayout {
  readonly pitchX: number
  readonly pitchZ: number
  /** Space between neighbouring keys. */
  readonly gap: number
  readonly height: number
  /** The surface the keys sit on. */
  readonly baseY: number
  /** The back edge of the function row. */
  readonly startZ: number
  /** The function row's depth, as a share of a full row. */
  readonly functionRowDepth: number
}

/** Every key as one instanced mesh, centred on x = 0. */
export function createKeys(material: Material, layout: KeyLayout): InstancedMesh {
  const count = KEY_ROWS.reduce((total, row) => total + row.length, 0)
  const keys = new InstancedMesh(new BoxGeometry(1, 1, 1), material, count)
  const matrix = new Matrix4()
  const rotation = new Quaternion()
  let index = 0
  KEY_ROWS.forEach((row, rowIndex) => {
    const depth = (rowIndex === 0 ? layout.functionRowDepth : 1) * layout.pitchZ - layout.gap
    const z = layout.startZ + (rowIndex + 0.5) * layout.pitchZ
    let x = (-ROW_UNITS * layout.pitchX) / 2
    for (const units of row) {
      const width = units * layout.pitchX
      const position = new Vector3(x + width / 2, layout.baseY + layout.height / 2, z)
      keys.setMatrixAt(index++, matrix.compose(position, rotation, new Vector3(width - layout.gap, layout.height, depth)))
      x += width
    }
  })
  keys.instanceMatrix.needsUpdate = true
  return keys
}

/** How far back to front the rows reach, from `startZ`. */
export function keyRowsDepth(layout: Pick<KeyLayout, 'pitchZ'>): number {
  return KEY_ROWS.length * layout.pitchZ
}
