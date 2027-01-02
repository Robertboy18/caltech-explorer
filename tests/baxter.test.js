import { Object3D, Vector3 } from 'three'
import { treeBatches, leaningTrunk, mallStems } from '../src/world/grounds/grove'
import { expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { stepIndex } from '../src/gameplay/stairs'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { ride } from '../src/gameplay/motion'
import { obstruction } from '../src/gameplay/navigation'
import { hallEntry } from '../src/world/baxter/baxter'
import { entryZ } from '../src/world/baxter/mallDecks'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'

function entrance() {
  const o = structuredClone(campus.buildings.find((b) => b.code === '077'))
  placeBuilding(o, grid.elevation)
  const steps = stepIndex(),
    contacts = createContacts(),
    benches = []
  const b = {
    steps,
    contacts,
    count: 0,
    box() {},
    cyl() {},
    quad() {},
    shape() {},
    tread(...args) {
      steps.add(...args)
    },
    bench(x, z, y, w, d, yaw) {
      benches.push([x, z, y])
      contacts.box(x, z, w, d, yaw, y - 0.65, y + 0.05)
    },
  }
  steps.shrubs = []
  hallEntry(b, o)
  const floor = Object.assign((x, z) => steps.height(x, z, grid.elevation(x, z)), {
    solids: steps.solids,
    contacts,
    railBlocked: steps.blocked,
  })
  const at = buildingIndex([o])
  const blocked = (x, z, tyre) => obstruction(at, () => false, floor, x, z, undefined, !tyre, tyre)
  return { floor, blocked, benches }
}

test('Baxter has three shallow risers and a clear, rideable landing before the off-centre doors', () => {
  const { floor, blocked } = entrance()
  expect(floor(-10, entryZ)).toBeCloseTo(2, 1)
  for (const z of [entryZ - 1.58, entryZ, entryZ + 1.9]) {
    let last = floor(-4, z),
      rises = 0
    for (let i = 0; i <= 70; i++) {
      const x = -4 + i * 0.1,
        y = floor(x, z)
      expect(y - last).toBeLessThan(0.209)
      if (y > last + 0.07) rises++
      last = y
    }
    expect(rises).toBe(3)
    expect(last).toBeCloseTo(2.44, 1)
  }
  const p = { x: -9.78, z: entryZ - 1.58, yaw: Math.PI / 2 }
  ride(p, 0, 18, floor, blocked)
  expect(p.x).toBeGreaterThan(3.66)
  expect(p.x).toBeLessThan(5)
  const distance = p.x + 9.78
  ride(p, 0, -distance, floor, blocked)
  expect(p.x).toBeCloseTo(-9.78, 1)
})

test('capped stair cheeks and indoor-facing planter keep the middle of the approach clear', () => {
  const { blocked, benches } = entrance()
  expect(benches).toHaveLength(2)
  for (const [x, z] of benches) expect(blocked(x, z, false)).toBeTruthy()
  expect(blocked(3.81, entryZ + 1.24, false)).toBeTruthy()
  for (let x = -8; x <= 2; x += 0.12) expect(blocked(x, entryZ, false)).toBeFalsy()
})

test('the forked grove keeps the previous order of transforms within each tree tile', () => {
  const rows = [
    [-5, -111, 3, 8, 0, 0, true],
    [248, 51, 3, 8.4],
    [-4, -89, 3, 8, 0, 0, true],
    [-12, -88, 1, 14],
    [-115, -128, 3, 7.5],
    [-20, -45, 3, 8, 0, 0, true],
  ]
  const batches = treeBatches(rows, (x, z, k) => k === 3)
  expect(batches.map((b) => b.forked)).toEqual([true, false, true, false])
  expect(batches.flatMap((b) => b.list.map((row) => row[0]))).toEqual([-5, -4, -115, -20, 248])
})

test('forked olive branches block the player at the limb and leave the walkway clear', () => {
  const contacts = createContacts()
  const tree = new Object3D()
  tree.position.set(-5, 1.91, -89)
  tree.scale.set(8.8, 8.46, 7.95)
  tree.rotation.y = 1.92
  tree.updateMatrix()
  leaningTrunk(contacts, tree, mallStems)
  for (const [a, b] of mallStems) {
    for (let i = 0; i <= 12; i++) {
      const p = new Vector3(...a).lerp(new Vector3(...b), i / 12).applyMatrix4(tree.matrix)
      expect(contacts.hits(p.x, p.z, 0.01, p.y - 0.03, p.y + 0.03)).toBe(true)
    }
  }
  for (let z = -94; z < -84; z += 0.1) expect(contacts.hits(-7.89, z, 0.47, 1.92, 3.72)).toBe(false)
})
