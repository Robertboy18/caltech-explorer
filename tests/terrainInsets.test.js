import { test, expect } from 'vitest'
import { Mesh, Scene, Vector3, Raycaster } from 'three'
import { terrainBuffers, terrainGrid, surveyNormals } from '../src/engine/terrainGrid'
import { groundTiles } from '../src/engine/groundTiles'
import { ranges } from '../src/engine/distance'

const x = Array.from({ length: 46 }, (_, i) => i - 20)
const z = Array.from({ length: 32 }, (_, i) => i - 14)
const plain = (x, z) => x * 0.03 - z * 0.02

test('flat extensions of stair cuts share samples without folding the adjoining grade', () => {
  const axis = [0, 1, 2, 3, 4]
  const lines = [1.15, 1.32, 1.85, 2.01, 2.22, 2.23, 2.25, 2.51, 2.68, 2.79]
  // Flat runs in both directions end in a saddle and a narrow riser.
  const height = (x, z) =>
    x < 2 ? (z < 2.25 ? 0.5 : 1) : z > 1.85 ? (x < 2.23 ? 1 : 0) : x * z
  const original = terrainGrid(terrainBuffers(axis, axis, height))
  const cut = {
    left: 0, right: 4, north: 0, south: 4, xs: lines, zs: lines, height,
  }
  const mesh = terrainBuffers(axis, axis, height, cut)
  const grid = terrainGrid(mesh)
  const { p, index, insets: [patch] } = grid
  const { xs, zs, slots } = patch
  expect(p.count).toBeLessThan(xs.length * zs.length - 40)
  expect(new Set(index).size).toBe(p.count)
  for (const [j,z] of zs.entries()) for (const [i,x] of xs.entries())
    expect(p.getY(slots[j*xs.length+i])).toBe(x*z === 0 || x === 4 || z === 4
      ? Math.fround(original.elevation(x,z))
      : Math.fround(height(x,z)))

  const edges = new Map()
  let area = 0
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k], b = index[k+1], c = index[k+2]
    const size = (p.getX(c)-p.getX(a))*(p.getZ(b)-p.getZ(a)) -
      (p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))
    expect(size).toBeGreaterThan(0)
    area += size / 2
    for (const [u, v] of [[a,b],[b,c],[c,a]]) {
      const key = u < v ? u+','+v : v+','+u
      edges.set(key, (edges.get(key) ?? 0) + (u < v ? 1 : -1))
    }
  }
  expect(area).toBeCloseTo(16, 8)
  for (const [key, balance] of edges) {
    const [u,v] = key.split(',').map(Number)
    const outside = [0,4].some(t => (p.getX(u) === t && p.getX(v) === t) ||
      (p.getZ(u) === t && p.getZ(v) === t))
    expect(Math.abs(balance)).toBe(outside ? 1 : 0)
  }
  // Past the saddle add a flat, uncut block to exercise both draw ranges.
  const long = [...axis, 5, 6, 7, 8, 9, 10, 11, 12]
  const tile = terrainBuffers(long, axis, (x,z) => x > 4 ? 1 : height(x,z), cut)
  const scene = new Scene()
  groundTiles(scene, new Mesh(tile), terrainGrid(tile))
  const change = ranges(scene)
  const ray = new Raycaster()
  for (const distance of [0, 2000]) {
    change(new Vector3(distance, 0, distance), false, null, false, false)
    expect(scene.children[0].geometry.drawRange.start === 0).toBe(distance === 2000)
    let delta = 0
    for (let j=1; j<zs.length; j++) for (let i=1; i<xs.length; i++) {
      const u = xs[i-1]*0.63 + xs[i]*0.37
      const v = zs[j-1]*0.79 + zs[j]*0.21
      ray.set(new Vector3(u, 12, v), new Vector3(0,-1,0))
      const hits = ray.intersectObjects(scene.children, false)
      expect(hits).toHaveLength(1)
      delta = Math.max(delta, Math.abs(hits[0].point.y - grid.elevation(u,v)))
    }
    expect(delta).toBeLessThan(1e-6)
  }
})

const left = {
  left: -7,
  right: -2,
  north: -4,
  south: 4,
  xs: [-6.375, -4.41],
  zs: [-0.88],
  height: (x, z) => plain(x, z) + 0.6,
}
const right = {
  left: -2,
  right: 4,
  north: -6,
  south: 6,
  xs: [1.27],
  zs: [1.32],
  height: (x, z) => plain(x, z) - 0.75,
}
const third = {
  left: 17,
  right: 20,
  north: -4,
  south: 6,
  xs: [18.94],
  zs: [0.32],
  height: (x, z) => plain(x, z) + 1.2,
}

test('several stepped courts preserve neighboring and distant grades, tile indices and seams', () => {
  const mesh = terrainBuffers(x, z, plain, [left, right, third])
  const g = terrainGrid(mesh)
  expect(g.xs).toEqual(x)
  expect(g.zs).toEqual(z)
  expect(g.insets).toHaveLength(3)
  expect(g.elevation(-4.41, -0.88)).toBeCloseTo(plain(-4.41, -0.88) + 0.6, 5)
  expect(g.elevation(1.27, 1.32)).toBeCloseTo(plain(1.27, 1.32) - 0.75, 5)
  expect(g.elevation(18.94, 0.32)).toBeCloseTo(plain(18.94, 0.32) + 1.2, 5)
  for (const a of [-12, -2, 8])
    for (let b = -10; b < 10; b += 0.13) expect(g.elevation(a, b)).toBeCloseTo(plain(a, b), 5)

  const scene = new Scene()
  groundTiles(scene, new Mesh(mesh), g)
  const change = ranges(scene)
  const ray = new Raycaster()
  for (const distance of [0, 2000]) {
    change(new Vector3(distance, 0, distance), false, null, false, false)
    for (const a of [-6.89, -6.4, -5.32, -2.574, -2.001, -1.999, -0.431, 1.677, 18.97]) {
      for (const b of [3.989, 0.694, -1.011, -3.888]) {
        ray.set(new Vector3(a, 12, b), new Vector3(0, -1, 0))
        const hits = ray.intersectObjects(scene.children, false)
        expect(hits).toHaveLength(1)
        expect(hits[0].point.y).toBeCloseTo(g.elevation(a, b), 5)
      }
    }
  }
})
test('overlapping local surfaces cannot replace the same ground cell twice', () => {
  expect(() => terrainBuffers(x, z, plain, [left, { ...right, left: -3 }])).toThrow(/overlap/i)
})
test('a single terrain inset still works with the original call signature', () => {
  const terrain = terrainBuffers(x, z, plain, left)
  expect(terrainGrid(terrain).elevation(-5, -1)).toBeCloseTo(plain(-5, -1) + 0.6, 6)
})

test('courts meeting on a shared edge inherit the uncut slope after every lighting rebuild', () => {
  const mesh = terrainBuffers(x, z, plain, [left, right])
  const desired = new Vector3(-0.03, 1, 0.02).normalize()
  for (let pass = 0; pass < 2; pass++) {
    if (pass) surveyNormals(mesh)
    for (const patch of mesh.parameters.insets) {
      const along = patch.seam.filter((e) => mesh.attributes.position.getX(e.at / 3) === -2)
      expect(along.length).toBeGreaterThan(6)
      for (const { at } of along) {
        const actual = new Vector3().fromArray(mesh.attributes.normal.array, at)
        expect(actual.length()).toBeCloseTo(1, 5)
        expect(actual.distanceTo(desired)).toBeLessThan(1e-5)
      }
    }
  }
})

test('refinements reuse existing survey points and grade from the unchanged survey', () => {
  const readOriginal = (x, z, g) => g(x, z) + g(-4, 0) - plain(-4, 0) + 0.6
  const mesh = terrainBuffers(x, z, plain, [
    { ...left, height: readOriginal },
    { ...right, height: readOriginal },
  ])
  const grid = terrainGrid(mesh)
  const p = mesh.attributes.position
  const used = new Set(mesh.index.array)
  const distinct = new Set()
  for (let i = 0; i < p.count; i++) distinct.add([p.getX(i), p.getZ(i)].join(','))
  expect(p.count).toBe(distinct.size)
  expect(used.size).toBe(p.count)
  for (const [a, b] of [
    [-4, -1],
    [-3, 0],
    [1.27, 1.32],
    [2.12, 1.12],
  ])
    expect(grid.elevation(a, b)).toBeCloseTo(plain(a, b) + 0.6, 5)
  expect(grid.elevation(-2, 0.473)).toBeCloseTo(plain(-2, 0.473), 5)
})
