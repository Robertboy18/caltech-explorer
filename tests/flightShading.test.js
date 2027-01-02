import { expect, test, vi } from 'vitest'
import { BoxGeometry, Mesh, MeshLambertMaterial, Scene, Vector3 } from 'three'
import { flightMaterials, flightShading, surfaceOrder } from '../src/engine/flightShading'

function campus() {
  const scene = new Scene()
  const wall = flightMaterials(new MeshLambertMaterial(), 106)
  const ground = flightMaterials(new MeshLambertMaterial(), 151)
  function mesh(material, z) {
    const g = new BoxGeometry(30, 20, 100).translate(0, 0, z)
    g.computeBoundingBox()
    const m = new Mesh(g, material)
    if (material === wall) m.userData.districtInRange = true
    else m.userData.staticTile = true
    scene.add(m)
    return m
  }
  const near = mesh(wall, 156),
    far = mesh(wall, 157),
    tile = mesh(ground, 201)
  const glass = new Mesh(near.geometry, wall.clone())
  glass.material.transparent = true
  scene.add(glass)
  const prepared = []
  const render = flightShading(scene, (m) => prepared.push(m.material))
  return { scene, wall, ground, near, far, tile, glass, prepared, render }
}

test('choose a shader using the closest point of the entire draw, including wide terrain tiles', () => {
  const { wall, ground, near, far, tile, glass, prepared, render } = campus()
  expect(prepared).toHaveLength(6)
  expect(new Set(prepared).size).toBe(6)
  expect(near.material).toBe(wall)
  expect(tile.material).toBe(ground)
  const eye = new Vector3()
  render(eye, true, () => {
    expect(near.material.defines).toEqual({ DRY_DAY_FLIGHT: 1 })
    expect(tile.material.defines).toEqual({ DRY_DAY_FLIGHT: 1 })
    expect(far.material.defines).toEqual({ DRY_DAY_FLIGHT: 1, DISTANT_SURFACE: 1 })
    expect(prepared).toContain(far.material)
    expect(glass.material.defines?.DISTANT_SURFACE).toBeUndefined()
  })
  // A change of sky or camera immediately changes the path.
  render(eye.setZ(-1), false, () => {
    expect(near.material.defines).toEqual({ DISTANT_SURFACE: 1 })
    expect(tile.material.defines).toEqual({ DISTANT_SURFACE: 1 })
  })
  render(eye.setZ(2), false, () => {
    expect(far.material).toBe(wall)
    expect(tile.material).toBe(ground)
  })
})

test('preserve local rider shadows, hidden meshes and replacement materials', () => {
  const { wall, near, far, tile, render } = campus()
  const replacement = (tile.material = new MeshLambertMaterial())
  const eye = new Vector3(0, 0, -300)
  far.visible = false
  render(
    eye,
    true,
    () => {
      expect(near.material.defines.DISTANT_SURFACE).toBe(1)
      expect(far.material).toBe(wall)
      expect(tile.material).toBe(replacement)
    },
    true,
  )
  render(eye.setZ(120), true, () => expect(near.material).toBe(wall), true)
})

test('restore ordinary materials on an interrupted draw or warmup', () => {
  const { scene, wall, near, far, tile, ground, render } = campus()
  const interrupt = vi.fn(() => {
    throw Error('interrupted')
  })
  expect(() => render(new Vector3(), true, interrupt)).toThrow('interrupted')
  expect(near.material).toBe(wall)
  expect(far.material).toBe(wall)
  expect(tile.material).toBe(ground)
  expect(() => flightShading(scene, interrupt)).toThrow('interrupted')
  expect(near.material).toBe(wall)
})

test('keep the original opaque sort order when a building crosses the fade boundary', () => {
  const { wall, near, far, render } = campus()
  function entry(m, z) {
    return { id: m.id, material: m.material, z, groupOrder: 0, renderOrder: 0, materialVariant: 0 }
  }
  render(new Vector3(), true, () => {
    const a = entry(near, 0.8),
      b = entry(far, 0.6)
    expect(a.material).not.toBe(b.material)
    expect(surfaceOrder(a, b)).toBeGreaterThan(0)
    expect(surfaceOrder(a, { ...b, z: 0.8 })).toBeLessThan(0)
    expect(surfaceOrder(a, { ...b, material: wall })).toBeGreaterThan(0)
    expect(surfaceOrder(a, { ...b, renderOrder: 1 })).toBeLessThan(0)
  })
})
