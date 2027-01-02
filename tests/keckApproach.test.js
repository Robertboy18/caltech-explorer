import { expect, test, vi } from 'vitest'
import { Raycaster, Scene, Vector3 } from 'three'
import { Batch } from '../src/engine/build'
import { cartHalfWidth } from '../src/gameplay/cartStops'
import { createContacts } from '../src/gameplay/contacts'
import { tileMesh } from '../src/engine/distance'
import { entranceLetters } from '../src/world/grounds/entranceLetters'
import { finishTable } from '../src/materials/finishTable'
import { inside } from '../src/gameplay/geo'
import { keckCourt } from '../src/world/keck/keck'
import { keckApproach } from '../src/world/keck/keckApproach'
import { ride } from '../src/gameplay/motion'
import { obstruction } from '../src/gameplay/navigation'
import { stepIndex } from '../src/gameplay/stairs'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'

const g = grid.elevation
const contacts = createContacts(),
  steps = stepIndex()
const circles = []
const insert = contacts.circle
contacts.circle = (...args) => {
  circles.push(args)
  insert(...args)
}
const b = new Batch(Object.assign(steps, { contacts, shrubs: [] }))
b.posts = []
keckCourt(b, g)
const mesh = b.mesh()
const floor = Object.assign((x, z) => steps.height(x, z, g(x, z)), {
  contacts,
  solids: steps.solids,
  railBlocked: steps.blocked,
})
const clear = () => false
const blocked = (x, z, tyre) => obstruction(clear, clear, floor, x, z, undefined, !tyre, tyre)

test('four planted clay pots and three short posts occupy distinct paved sites at Michigan', () => {
  const row = circles.filter(([x, z, , low]) =>
    Math.abs(x + 64) < 1 && z < -251 && z > -267 && low < g(x, z),
  )
  const pots = row.filter(([, , r]) => r > 0.38 && r < 0.55)
  const posts = row.filter(([, , r]) => r > 0.07 && r < 0.15)
  expect(pots).toHaveLength(4)
  expect(posts).toHaveLength(3)
  expect(row).toHaveLength(7)
  const path = campus.surfaces.find(([kind, ring]) => kind === 'Path' && inside(ring, -64, -257))[1]
  for (const [x, z, r, , high] of row) {
    expect(inside(path, x, z)).toBe(true)
    expect(high - g(x, z)).toBeGreaterThan(0.65)
    expect(blocked(x, z, false)).toBeTruthy()
    expect(blocked(x, z, true)).toBeTruthy()
    expect(obstruction(clear, clear, floor, x, z)).toBeTruthy()
    expect(contacts.hits(x + r + 0.05, z, 0.02, g(x, z), high)).toBe(false)
    expect(contacts.hits(x, z, 0.02, high + 1.3, high + 1.5)).toBe(false)
  }
  for (const [x, z] of pots) {
    expect(contacts.hits(x, z, 0.02, g(x, z) + 1, g(x, z) + 1.1)).toBe(true)
    expect(steps.shrubs.some(([u, y, v]) =>
      Math.hypot(u - x, v - z) < 0.5 && y > g(x, z) + 1,
    )).toBe(true)
  }
})

test('the stone name wall, matching return and east screen stop players below their tops', () => {
  for (const [x, z] of [[-75.2, -249.2], [-89, -249.2], [-78, -213]]) {
    expect(blocked(x, z, false)).toBeTruthy()
    expect(obstruction(clear, clear, floor, x, z, g(x, z) + 2.3)).toBeFalsy()
  }
})

test('the low joint aligns across the two white panels below the north inscription', () => {
  const low = g(-78.05, -249.4)
  for (const x of [-75.215, -82]) {
    const ray = new Raycaster(new Vector3(x, low + 0.78, -249.72), new Vector3(0, 0, 1))
    const joint = ray.intersectObject(mesh)[0].distance
    ray.ray.origin.y += 0.1
    const wall = ray.intersectObject(mesh)[0].distance
    expect(wall - joint).toBeGreaterThan(0.003)
    expect(wall - joint).toBeLessThan(0.02)
  }
})

test('the planted bowls taper into the pavement and stop a moving bike', () => {
  // 13,500 before adding the full crossing and courtyard plaque.
  expect(b.count / 3).toBeLessThanOrEqual(15000)
  for (const z of [-259.5, -257, -254.5, -252]) {
    const ray = new Raycaster(new Vector3(-68, g(-64, z) + 0.56, z), new Vector3(1, 0, 0))
    const top = ray.intersectObject(mesh)[0]
    expect(top).toBeDefined()
    ray.ray.origin.y = g(-64, z) + 0.018
    const foot = ray.intersectObject(mesh)[0]
    expect(foot.point.x - top.point.x).toBeGreaterThan(0.04)
    const p = { x: -68, z, yaw: Math.PI / 2 }
    ride(p, 0, 7, floor, blocked)
    expect(p.x).toBeLessThan(top.point.x)
    expect(p.x).toBeGreaterThan(top.point.x - 1.8)
  }
})

test('reduced detail keeps the four terracotta silhouettes, three posts and sign backing', () => {
  const decor = new Batch({ shrubs: [] })
  const scene = new Scene()
  keckApproach(decor, g, (x) => floor(x, -247.33))
  tileMesh(scene, decor.mesh(finishTable()), 86, [], { count: 0, simplified: [] })
  let triangles = 0
  for (const tile of scene.children) {
    tile.userData.range?.(new Vector3(0, 0, 0), true, false, 'low')
    const { index, drawRange } = tile.geometry
    triangles += Math.min(index.count, drawRange.count) / 3
  }
  expect(triangles).toBeLessThan(1200)
  for (const z of [-266.1, -264.16, -262, -259.5, -257, -254.5, -252]) {
    const ray = new Raycaster(new Vector3(-67, g(-64, z) + 0.5, z), new Vector3(1, 0, 0))
    expect(ray.intersectObjects(scene.children)[0].point.x).toBeCloseTo(-64, 0)
  }
  const view = new Vector3(-100.38, g(-100.38, -210.32) + 0.56, -208)
  const ray = new Raycaster(view, new Vector3(0, 0, -1))
  expect(ray.intersectObjects(scene.children)[0].point.z).toBeCloseTo(-210.285)
})

test('two opposing pairs of marker lights flank the ramp and stay clear of its slope', () => {
  for (const x of [-64, -67]) {
    for (const z of [-248.47, -246.19]) {
      const y = floor(x, -247.33)
      expect(contacts.hits(x, z, 0.12, y + 0.1, y + 0.34)).toBe(true)
      expect(contacts.hits(x, z, 0.12, y + 0.66, y + 0.79)).toBe(false)
    }
  }
  for (let x = -77.5; x < -61; x += 0.2)
    for (const z of [-247.78, -247.33, -246.88]) expect(blocked(x, z, false)).toBeFalsy()
})

test('preserve the Broad Walk centreline, gaps through the row, Michigan and house steps', () => {
  for (const z of [-263.08, -258.25, -255.75, -253.25]) {
    const p = { x: -68, z, yaw: Math.PI / 2 }
    ride(p, 0, 8, floor, blocked)
    expect(p.x).toBeCloseTo(-60)
    ride(p, 0, -8, floor, blocked)
    expect(p.x).toBeCloseTo(-68)
  }
  // The two swept tracks of the campus cart must fit on the mapped walk.
  for (const s of [-1, 1])
    for (let x = -67; x < -60; x += 0.2)
      expect(contacts.hits(x, -263.08 + s * cartHalfWidth / 2, 0.52, 3.7, 6.2)).toBe(false)
  for (let z = -267; z < -241; z += 0.2) expect(blocked(-59.24, z, false)).toBeFalsy()
  for (let z = -250; z < -244; z += 0.1) expect(blocked(-78.05, z, false)).toBeFalsy()
})

test('the second sign faces the south walk and shares the entrance lettering atlas', () => {
  const scene = new Scene(),
    lines = []
  const ctx = { fillText: (s) => lines.push(s) }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  try {
    entranceLetters(scene, [], g)
  } finally {
    vi.unstubAllGlobals()
  }
  expect(scene.children).toHaveLength(1)
  expect(lines).toContain('THE KECK CENTER')
  expect(lines).toContain('IN HONOR OF W.M. KECK JR.')
  const { position, uv } = scene.children[0].geometry.attributes
  const coords = Array.from({ length: position.count }, (_, i) =>
    [position.getX(i), position.getY(i), position.getZ(i)],
  ).filter(([x, , z]) => x > -103 && x < -99 && z > -213 && z < -208)
  // Two separate rows give the smaller dedication its own type size.
  expect(coords).toHaveLength(8)
  expect(coords[0][1]).toBeGreaterThan(coords[6][1])
  for (const i of [0, 4]) expect(coords[i + 1][0]).toBeGreaterThan(coords[i][0])
  for (let i = 0; i < uv.count; i += 4)
    for (let j = 0; j < i; j += 4)
      expect(uv.getX(i) >= uv.getX(j + 1) || uv.getX(j) >= uv.getX(i + 1) ||
        uv.getY(i) >= uv.getY(j + 2) || uv.getY(j) >= uv.getY(i + 2)).toBe(true)
  const [x, , z] = coords[0]
  const bed = campus.surfaces.find(([kind, ring]) => kind === 'Planting beds' && inside(ring, x, z))
  expect(bed).toBeTruthy()
  for (const [u, y, v] of coords) {
    expect(inside(bed[1], u, v)).toBe(true)
    expect(contacts.hits(u, v - 0.04, 0.05, y - 0.05, y + 0.05)).toBe(true)
  }
  for (let v = -215; v < -207; v += 0.1) expect(blocked(-98, v, false)).toBeFalsy()
})
