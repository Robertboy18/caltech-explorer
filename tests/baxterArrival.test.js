import { expect, test } from 'vitest'
import { Mesh, Raycaster, Vector3 } from 'three'
import { hallEntry } from '../src/world/baxter/baxter'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { district } from '../src/engine/distance'
import { finishTable } from '../src/materials/finishTable'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { entryZ } from '../src/world/baxter/mallDecks'
import { flightBlocked } from '../src/gameplay/navigation'
import { stepIndex } from '../src/gameplay/stairs'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'

const hall = structuredClone(campus.buildings.find((o) => o.code === '077'))
placeBuilding(hall, grid.elevation)
const steps = Object.assign(stepIndex(), { contacts: createContacts(), shrubs: [], bench() {} })
const batch = new Batch(steps)
hallEntry(batch, hall)
const block = district(batch.mesh(finishTable()))
const near = new Mesh(block.geometry, block.material)
block.userData.range(new Vector3(-110, 5, entryZ), true, false, 'low')
const far = new Mesh(block.geometry, near.material)

function ceiling(mesh, x, dz) {
  const ray = new Raycaster(new Vector3(x, 9, entryZ + dz), new Vector3(0, 1, 0))
  return ray.intersectObject(mesh)[0].point.y
}

test('three recessed ceiling wells stay open above the Baxter steps at both distances', () => {
  for (const mesh of [near, far]) {
    const lip = ceiling(mesh, 1.5, 1)
    for (const dz of [-1.85, 0, 1.85]) {
      const high = ceiling(mesh, 1.5, dz)
      expect(high - lip).toBeGreaterThan(0.45)
      expect(high).toBeLessThan(14.22)
    }
    // The projecting middle opening extends farther toward the Mall.
    expect(ceiling(mesh, -0.18, 0)).toBeGreaterThan(lip + 0.45)
    for (const dz of [-1.85, 1.85]) expect(ceiling(mesh, -0.18, dz)).toBeCloseTo(lip)
  }
})

test('the ceiling contact follows both the ribs and the angled edges of the openings', () => {
  for (const x of [-0.57, -0.18, 1.5, 3.9, 4.65]) {
    for (const dz of [-3, -1.85, -1, 0, 1, 1.85, 3]) {
      const y = ceiling(near, x, dz)
      const hit = (h) => steps.solids.hits(x, entryZ + dz, 0.015, h - 0.01, h + 0.01)
      expect(hit(y - 0.05)).toBe(false)
      expect(hit(y + 0.05)).toBe(true)
    }
  }
  const at = buildingIndex([hall])
  const floor = Object.assign((x, z) => steps.height(x, z, grid.elevation(x, z)), {
    solids: steps.solids,
    contacts: steps.contacts,
  })
  const blocked = (dz, eye) => Boolean(flightBlocked(at, () => false, floor, 1.5, entryZ + dz, eye))
  for (const dz of [-1.85, -1, 0, 1, 1.85]) {
    expect(blocked(dz, 12.4)).toBe(false)
    expect(blocked(dz, 12.9)).toBe(Math.abs(dz) === 1)
    expect(blocked(dz, 13.4)).toBe(true)
  }
})

test('small notices on the two glass doors appear only at close range', () => {
  const [x, z] = hall.p[16],
    [X, Z] = hall.p[17]
  const along = new Vector3(X - x, 0, Z - z).normalize()
  const inward = new Vector3(along.z, 0, -along.x)
  for (const a of [1.57, 2.415]) {
    const start = new Vector3(x, 2.47 + 1.46, z).addScaledVector(along, a).sub(inward)
    const ray = new Raycaster(start, inward)
    const front = (mesh) => ray.intersectObject(mesh)[0].distance
    expect(front(far) - front(near)).toBeGreaterThan(0.006)
    expect(front(far) - front(near)).toBeLessThan(0.03)
  }
})

test('distant masonry keeps both folded walls without drawing thousands of tile faces', () => {
  expect(near.geometry.index.count / 3).toBeLessThan(5200)
  expect(far.geometry.index.count / 3).toBeLessThan(900)
  for (const dz of [-3, 2.4]) {
    const ray = new Raycaster(new Vector3(0, 8, entryZ + dz), new Vector3(1, 0, 0))
    const wall = (mesh) => ray.intersectObject(mesh)[0].point.x
    expect(wall(far)).toBeCloseTo(wall(near), 1)
  }
})
