import { Box3, Vector3, type BufferGeometry, type Material, type Mesh, type Object3D } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { createDeviceMaterials } from './deviceMaterials'
import { FINISHES } from './finishes'
import { createLaptop, LID_CLOSED, LID_OPEN } from './laptopModel'
import { createPc } from './pcModel'
import { createPhone } from './phoneModel'
import { createTablet } from './tabletModel'

const materials = createDeviceMaterials(FINISHES.silver)
const SHARED_MATERIALS = new Set<Material>(Object.values(materials))

function worldBox(object: Object3D): Box3 {
  object.updateWorldMatrix(true, true)
  return new Box3().setFromObject(object)
}

function meshesOf(object: Object3D): Mesh[] {
  const found: Mesh[] = []
  object.traverse((child) => {
    if ((child as Mesh).isMesh) found.push(child as Mesh)
  })
  return found
}

function geometriesOf(object: Object3D): BufferGeometry[] {
  return [...new Set(meshesOf(object).map((mesh) => mesh.geometry))]
}

/** The way the screen faces, in world space. */
function screenNormal(group: Object3D, screenName: string): Vector3 {
  group.updateWorldMatrix(true, true)
  const screen = group.getObjectByName(screenName) as Object3D
  return new Vector3(0, 0, 1).transformDirection(screen.matrixWorld)
}

/** Everything but the screen wears the shared materials, so one finish recolours every device. */
function expectSharedMaterials(group: Object3D, screenName: string): void {
  const meshes = meshesOf(group).filter((mesh) => !mesh.name.startsWith(screenName))
  expect(meshes.some((mesh) => mesh.material === materials.body)).toBe(true)
  for (const mesh of meshes) expect(SHARED_MATERIALS.has(mesh.material as Material), mesh.name).toBe(true)
}

function openLaptopTop(): number {
  const laptop = createLaptop(materials)
  laptop.lid.rotation.x = LID_OPEN
  return worldBox(laptop.group).max.y
}

describe('createLaptop', () => {
  it('hinges the lid at the back of the base', () => {
    const { lid } = createLaptop(materials)
    expect(lid.position.x).toBeCloseTo(0)
    expect(lid.position.y).toBeCloseTo(0.075)
    expect(lid.position.z).toBeCloseTo(-1.025)
  })

  it('starts closed, with the lid lying flat on the base', () => {
    const { group, lid } = createLaptop(materials)
    expect(lid.rotation.x).toBe(LID_CLOSED)
    expect(worldBox(group).max.y).toBeLessThan(0.15)
  })

  it('stands the lid up when opened', () => {
    const { group, lid } = createLaptop(materials)
    lid.rotation.x = LID_OPEN
    expect(worldBox(lid).max.y).toBeGreaterThan(1.9)
    expect(worldBox(group).min.y).toBeCloseTo(0, 2)
  })

  it('names the parts the scene animates', () => {
    const { group } = createLaptop(materials)
    expect(group.name).toBe('laptop')
    expect(group.getObjectByName('laptop-lid')).toBeDefined()
    expect(group.getObjectByName('laptop-screen-base')).toBeDefined()
  })

  it('has a 16:10 screen', () => {
    expect(createLaptop(materials).screenAspect).toBeCloseTo(1.6)
  })

  it('disposes its geometry', () => {
    const laptop = createLaptop(materials)
    const spies = geometriesOf(laptop.group).map((geometry) => vi.spyOn(geometry, 'dispose'))
    laptop.dispose()
    for (const spy of spies) expect(spy).toHaveBeenCalled()
  })
})

describe('createPhone', () => {
  it('stands upright on the ground', () => {
    const box = worldBox(createPhone(materials).group)
    expect(box.min.y).toBeCloseTo(0, 1)
    expect(box.max.y - box.min.y).toBeGreaterThan(1.49)
    expect(box.max.y - box.min.y).toBeLessThan(1.55)
  })

  it('has a screen shaped like a modern phone', () => {
    expect(createPhone(materials).screenAspect).toBeCloseTo(0.466, 2)
  })

  it('names the parts the scene animates', () => {
    const { group } = createPhone(materials)
    expect(group.name).toBe('phone')
    expect(group.getObjectByName('phone-screen-base')).toBeDefined()
  })

  it('disposes its geometry', () => {
    const phone = createPhone(materials)
    const spies = geometriesOf(phone.group).map((geometry) => vi.spyOn(geometry, 'dispose'))
    phone.dispose()
    for (const spy of spies) expect(spy).toHaveBeenCalled()
  })
})

describe('createTablet', () => {
  it('stands on the ground', () => {
    expect(worldBox(createTablet(materials).group).min.y).toBeCloseTo(0, 2)
  })

  it('has a 4:3 screen in landscape', () => {
    expect(createTablet(materials).screenAspect).toBeCloseTo(4 / 3)
  })

  it('tips back like the laptop lid, so its screen faces up toward the camera', () => {
    const normal = screenNormal(createTablet(materials).group, 'tablet-screen-base')
    expect(normal.y).toBeGreaterThan(0.1)
    expect(normal.z).toBeGreaterThan(0.9)
  })

  it('stays lower than the open laptop', () => {
    expect(worldBox(createTablet(materials).group).max.y).toBeLessThan(openLaptopTop() + 0.2)
  })

  it('names the parts the scene animates', () => {
    const { group } = createTablet(materials)
    expect(group.name).toBe('tablet')
    expect(group.getObjectByName('tablet-screen-base')).toBeDefined()
  })

  it('wears the shared materials, so a finish recolours it', () => {
    expectSharedMaterials(createTablet(materials).group, 'tablet-screen')
  })

  it('disposes its geometry', () => {
    const tablet = createTablet(materials)
    const spies = geometriesOf(tablet.group).map((geometry) => vi.spyOn(geometry, 'dispose'))
    tablet.dispose()
    for (const spy of spies) expect(spy).toHaveBeenCalled()
  })
})

describe('createPc', () => {
  it('stands on the ground', () => {
    expect(worldBox(createPc(materials).group).min.y).toBeCloseTo(0, 2)
  })

  it('has the laptop screen shape, so one crop of a screenshot fits both', () => {
    expect(createPc(materials).screenAspect).toBeCloseTo(createLaptop(materials).screenAspect)
  })

  it('stands taller than the open laptop, but inside the composition', () => {
    const top = worldBox(createPc(materials).group).max.y
    expect(top).toBeGreaterThan(openLaptopTop())
    expect(top).toBeLessThan(2.45)
  })

  it('faces its screen forward', () => {
    expect(screenNormal(createPc(materials).group, 'pc-screen-base').z).toBeGreaterThan(0.99)
  })

  it('has a keyboard in front of its screen', () => {
    const { group } = createPc(materials)
    const keyboard = group.getObjectByName('pc-keyboard') as Object3D
    const screen = group.getObjectByName('pc-screen-base') as Object3D
    expect(worldBox(keyboard).min.z).toBeGreaterThan(worldBox(screen).max.z)
  })

  it('names the parts the scene animates', () => {
    const { group } = createPc(materials)
    expect(group.name).toBe('pc')
    expect(group.getObjectByName('pc-screen-base')).toBeDefined()
  })

  it('wears the shared materials, so a finish recolours it', () => {
    expectSharedMaterials(createPc(materials).group, 'pc-screen')
  })

  it('disposes its geometry', () => {
    const pc = createPc(materials)
    const spies = geometriesOf(pc.group).map((geometry) => vi.spyOn(geometry, 'dispose'))
    pc.dispose()
    for (const spy of spies) expect(spy).toHaveBeenCalled()
  })
})
