import { expect, test } from 'vitest'
import { Euler, Vector3 } from 'three'
import { grid } from './terrainFixture'
import { data } from './visitFixture'
import { createContacts } from '../src/gameplay/contacts'
import { inside } from '../src/gameplay/geo'
import { pathLamps } from '../src/world/grounds/pathLamps'
import { schlingerPhone } from '../src/world/grounds/plazas'
import { eastRacks } from '../src/world/hameetman/hameetmanWalk'
import { browneRocks } from '../src/world/browne/browne'
import { staticBlock, arrivalBlock } from '../rooms/playfield'

const g = grid.elevation
const visit = (fn) => {
  const contacts = createContacts(),
    bars = [],
    boxes = [],
    stones = []
  fn(
    {
      contacts,
      cyl: (...p) => bars.push(p),
      box: (...p) => boxes.push(p),
      shape: (...p) => stones.push(p),
      quad() {},
      fine(f) {
        f()
      },
    },
    g,
  )
  return { contacts, bars, boxes, stones }
}
test('five two-rail stands face the path past Hameetman without blocking the Page turn', () => {
  const { contacts, bars, boxes } = visit(eastRacks)
  expect(bars).toHaveLength(10)
  expect(boxes).toHaveLength(10)
  for (let i = 0; i < 5; i++) {
    const x = 150.49 + 1.01 * i,
      z = 58.12
    for (const d of [-0.57, 0.57]) {
      const p = bars.find(([X, , Z]) => Math.hypot(x - X, z + d - Z) < 0.04)
      expect(p[1] - p[4] / 2).toBeLessThan(g(x, z + d))
      expect(inside(data.surfaces[1193][1], x, z + d)).toBe(true)
      expect(contacts.hits(x, z + d, 0.04, g(x, z), g(x, z) + 1)).toBe(true)
    }
    expect(contacts.hits(x, z, 0.22, g(x, z) + 0.91, g(x, z) + 1.4)).toBe(false)
  }
  for (let z = 52; z < 65; z += 0.1) expect(contacts.hits(155.1, z, 0.46, -4, 1)).toBe(false)
})
test('the emergency phone faces the west bend and all three lamps are clear of the cycleway', () => {
  const { contacts, boxes } = visit(schlingerPhone)
  const [x, z] = [-107.53, -10.86],
    y = g(x, z)
  expect(contacts.hits(x, z, 0.12, y, y + 1.82)).toBe(true)
  const button = boxes.find((b) => b.includes('#a83822'))
  expect(button[0]).toBeLessThan(x - 0.14)
  expect(button[2]).toBeCloseTo(z, 4)
  for (const p of [
    [-127, -13.75],
    [-107.65, -9.95],
    [-78.62, -10.56],
  ])
    expect(pathLamps).toContainEqual(p)
})
test('the pale stones sit entirely in the sloping lawn north of the Browne walk', () => {
  const { contacts, stones } = visit(browneRocks)
  expect(stones).toHaveLength(5)
  for (const [geometry, x, y, z, w, h, d, , ry, rz, rx] of stones) {
    const p = geometry.attributes.position
    const rotation = new Euler(rx, ry, rz, 'YXZ')
    for (let i = 0; i < p.count; i++) {
      const tip = new Vector3()
        .fromBufferAttribute(p, i)
        .multiply(new Vector3(w, h, d))
        .applyEuler(rotation)
      if (y + tip.y > g(x + tip.x, z + tip.z)) {
        expect(contacts.hits(x + tip.x, z + tip.z, 0.001, y + tip.y - 0.01, y + tip.y)).toBe(true)
      }
    }
    expect(y - h).toBeLessThan(g(x, z))
    expect(y + h).toBeGreaterThan(g(x, z) + 0.18)
    expect(contacts.hits(x, z, 0.05, g(x, z), g(x, z) + 1)).toBe(true)
    for (let j = 0; j < 32; j++) {
      const a = (j * Math.PI) / 16,
        r = Math.max(w, d)
      expect(inside(data.surfaces[657][1], x + r * Math.cos(a), z + r * Math.sin(a))).toBe(true)
      expect(inside(data.surfaces[106][1], x + r * Math.cos(a), z + r * Math.sin(a))).toBe(false)
    }
  }
})
test('room placements exclude hardware and support the open turn off the bike path', () => {
  for (const fn of [staticBlock, arrivalBlock, (x, z) => arrivalBlock(x, z, true)]) {
    for (const [x, z] of [
      [-107.53, -10.86],
      [-107.65, -9.95],
      [-127, -13.75],
      [-78.62, -10.56],
      [121.47, 98.44],
      [154.53, 58.12],
    ])
      expect(fn(x, z), [x, z].join()).toBe(true)
    for (const [x, z] of [
      [-127, -11.2],
      [-105, -12.5],
      [-76, -11],
      [156.13, 58.12],
      [155.99, 65.27],
      [151.1, 63.82],
    ])
      expect(fn(x, z), [x, z].join()).toBe(false)
  }
})
