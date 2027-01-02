import { expect, test } from 'vitest'
import * as T from 'three'
import { terrainBuffers, terrainGrid } from '../src/engine/terrainGrid'
import { groundTiles } from '../src/engine/groundTiles'
import { ranges } from '../src/engine/distance'

function setup(axis, height) {
  const geometry = terrainBuffers(axis, axis, height)
  const grid = terrainGrid(geometry)
  const scene = new T.Scene()
  const ground = new T.Mesh(geometry)
  ground.receiveShadow = true
  groundTiles(scene, ground, grid)
  const apply = ranges(scene)
  const at = (x, maximum = false) => {
    apply(new T.Vector3(x, 2, x), false, null, false, maximum)
    return scene.children.flatMap(({ geometry: g }) =>
      Array.from(g.index.array.subarray(g.drawRange.start, g.drawRange.start + g.drawRange.count)),
    )
  }
  return { scene, geometry, grid, at }
}
function triangles(indices) {
  const out = []
  for (let i = 0; i < indices.length; i += 3) out.push(indices.slice(i, i + 3).join(','))
  return out.sort()
}
test('tiled ground shares the survey and preserves every close triangle and its winding', () => {
  const axis = Array.from({ length: 134 }, (_, i) => i * 1.4 - 93)
  const { scene, geometry, at } = setup(axis, (x, z) => Math.sin(x + z))
  expect(scene.children.length).toBeGreaterThan(1)
  for (const m of scene.children) {
    expect(m.receiveShadow).toBe(true)
    expect(m.userData.staticTile).toBe(true)
    expect(m.geometry.attributes.position).toBe(geometry.attributes.position)
    expect(m.geometry.attributes.normal).toBe(geometry.attributes.normal)
    expect(m.geometry.attributes.uv).toBe(geometry.attributes.uv)
    for (const i of m.geometry.index.array) {
      const v = new T.Vector3().fromBufferAttribute(geometry.attributes.position, i)
      if (!m.geometry.boundingBox.containsPoint(v)) throw Error('Ground lies outside tile')
    }
  }
  expect(triangles(at(0))).toEqual(triangles(Array.from(geometry.index.array)))
})
test('a distant slope keeps the edge chain and area with fewer faces, maximum and return restore all', () => {
  const axis = Array.from({ length: 13 }, (_, i) => i ** 1.32)
  const { at, grid } = setup(axis, (x, z) => 2 + 0.017 * x - 0.03 * z)
  const near = at(0),
    far = at(660)
  expect(far.length).toBeLessThan(near.length * 0.6)
  const edges = new Map()
  let area = 0
  for (let i = 0; i < far.length; i += 3) {
    const [a, b, c] = far.slice(i, i + 3).map((k) => new T.Vector3().fromBufferAttribute(grid.p, k))
    const up = b.sub(a).cross(c.sub(a)).y
    expect(up).toBeGreaterThan(0)
    area += up / 2
    for (let j = 0; j < 3; j++) {
      const key = [far[i + j], far[i + ((j + 1) % 3)]].sort().join('/')
      edges.set(key, (edges.get(key) ?? 0) + 1)
    }
  }
  expect(area).toBeCloseTo(grid.xs.at(-1) ** 2, 5)
  expect([...edges.values()].filter((n) => n === 1)).toHaveLength(48)
  expect([...edges.values()].every((n) => n <= 2)).toBe(true)
  expect(at(660, true)).toEqual(near)
  expect(at(660)).toEqual(far)
  expect(at(0)).toEqual(near)
})
test('an isolated step is preserved even at a distance', () => {
  const { at, grid } = setup([0, 1, 2, 3, 4, 5, 6], (x, z) => (x === 2 && z === 2 ? 0.28 : 0))
  expect(at(640)).toEqual(at(0))
  expect(grid.elevation(2, 2)).toBeCloseTo(0.28)
})

test.each([
  ['plane', (x, z) => 2 + .017 * x - .03 * z],
  ['ridge', (x, z) => Math.sin(x + z)],
  ['mixed', (x, z) => x < 36 ? 0 : Math.sin(x + z)],
])('a narrow lens trims %s tiles without cutting visible triangles or changing detail', (_, height) => {
  const axis = Array.from({ length: 73 }, (_, i) => i)
  const { scene } = setup(axis, height)
  const tile = scene.children[0], g = tile.geometry
  const { index, attributes: { position } } = g, version = index.version
  const cam = new T.OrthographicCamera(-6, 6, 4, -4, .1, 500)
  cam.rotation.x = -Math.PI / 2
  scene.add(cam)
  scene.userData.outdoors = true
  const apply = ranges(scene)
  const p = new T.Vector3(), box = new T.Box3()
  function check({ start, count }, maximum, z) {
    // Pan the lens across the tile without moving the eye or resetting detail.
    cam.top = 40 - z
    cam.bottom = 32 - z
    cam.updateProjectionMatrix()
    apply(cam.position, false, cam, false, maximum)
    const lo = g.drawRange.start, hi = lo + g.drawRange.count
    expect(tile.visible).toBe(true)
    expect(lo).toBeGreaterThanOrEqual(start)
    expect(hi).toBeLessThanOrEqual(start + count)
    expect(hi - lo).toBeLessThan(count)
    if (z === 62) expect(lo).toBeGreaterThan(start)
    if (z === 7) expect(hi).toBeLessThan(start + count)
    expect(lo % 3 + hi % 3).toBe(0)
    const lens = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    for (let i = start; i < start + count; i += 3) {
      if (i >= lo && i < hi) continue
      box.makeEmpty()
      for (let j = i; j < i + 3; j++)
        box.expandByPoint(p.fromBufferAttribute(position, index.array[j]))
      if (lens.intersectsBox(box)) throw Error('A visible ground face was removed')
    }
  }
  for (const [alt, maximum] of [[24, false], [280, false], [280, true], [24, false]]) {
    cam.position.set(42, alt, 36)
    apply(cam.position, false, null, false, maximum)
    const original = { ...g.drawRange }
    for (const z of [7, 62, 36]) check(original, maximum, z)
    apply(cam.position, false, null, false, maximum)
    expect(g.drawRange).toEqual(original)
    expect(g.index).toBe(index)
    expect(index.version).toBe(version)
  }
})

test('the final partial patch and small changes of grade stay within the vertical error budget', () => {
  const axis = Array.from({ length: 15 }, (_, i) => i * 0.7)
  const { grid, at, geometry } = setup(
    axis,
    (x, z) => 0.07 * x - 0.013 * z + 0.004 * Math.sin(x * 3 + z),
  )
  const far = at(500)
  expect(far.length).toBeLessThan(geometry.index.count)
  const triangles3D = []
  for (let i = 0; i < far.length; i += 3) {
    const [a, b, c] = far.slice(i, i + 3).map((k) => new T.Vector3().fromBufferAttribute(grid.p, k))
    triangles3D.push(new T.Triangle(a, b, c))
  }
  const hit = new T.Vector3()
  let peak = 0
  for (let i = 0; i < 48; i++)
    for (let j = 0; j < 48; j++) {
      const x = (i + 0.33) * 0.2,
        z = (j + 0.5) * 0.2
      const ray = new T.Ray(new T.Vector3(x, 8, z), new T.Vector3(0, -1, 0))
      if (!triangles3D.some((t) => ray.intersectTriangle(t.a, t.b, t.c, true, hit)))
        throw Error('Terrain gap')
      peak = Math.max(peak, Math.abs(hit.y - grid.elevation(x, z)))
    }
  expect(peak).toBeLessThanOrEqual(0.02)
})
