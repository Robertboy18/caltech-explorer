import { test, expect } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { firstMark, lastMark, radius, lane, straight, oval } from '../src/world/athletics/athletics'
import { fieldEquipment, fieldPlanting } from '../src/world/athletics/southField'
import { lightMap } from '../src/engine/lighting'
import { lightTexel } from './lightTexel'

function mockField() {
  const contacts = createContacts(),
    seats = [],
    wire = [],
    fixtures = [],
    trees = []
  const ground = (x, z) => -0.002 * x - 0.001 * z
  const b = {
    contacts,
    fixtures,
    bench: (...args) => seats.push(args),
    cyl() {},
    quad() {},
    box() {},
    uplight() {},
  }
  fieldEquipment(b, ground, (...args) => wire.push(args))
  fieldPlanting(trees, () => {})
  const blocked = (x, z, r = 0.52, h = 0) =>
    contacts.hits(x, z, r, ground(x, z) + h, ground(x, z) + h + 2.1)
  return { blocked, contacts, wire, seats, fixtures, trees, ground }
}
test('the net wraps the western pad, leaves the field end open and never hides labels', () => {
  const { blocked, contacts, wire } = mockField()
  const nets = wire.filter(([, , , z, , h]) => z > 490 && h > 6)
  expect(nets.length).toBeGreaterThanOrEqual(6)
  for (const [x, z, X, Z, lo, hi] of nets) {
    expect(lo).toBeLessThanOrEqual(0.1)
    for (let t = 0; t <= 1; t += 0.125) {
      const a = x + (X - x) * t,
        b = z + (Z - z) * t
      expect(blocked(a, b, 0.06, hi - 0.22)).toBe(true)
      expect(blocked(a, b, 0.06, hi + 0.34)).toBe(false)
    }
  }
  for (let x = -181; x < -168; x += 0.1) expect(blocked(x, 504.55)).toBe(false)
  expect(blocked(-184.2, 504.5)).toBe(true)
  expect(contacts.blocksView({ x: -188, y: 1.7, z: 504.4 }, { x: -177, y: 2, z: 504.4 })).toBe(
    false,
  )
})

test('the track, both bends, all sprint lanes and the long jump runway stay clear', () => {
  const { blocked, trees } = mockField()
  const [x, z, a] = oval
  let count = 0
  function interval(u, v) {
    const X = x + u * Math.cos(a) - v * Math.sin(a),
      Z = z + u * Math.sin(a) + v * Math.cos(a)
    if (blocked(X, Z) || trees.some(([px, pz]) => (px - X) ** 2 + (pz - Z) ** 2 < 1.6 ** 2))
      throw Error('Track obstructed at ' + [X, Z])
    count++
  }
  for (let i = 0; i < 8; i++) {
    const r = radius + lane * (i + 0.5)
    for (let u = firstMark; u < lastMark; u += 0.25) interval(u, r)
    if (i >= 6) continue
    for (const s of [-1, 1]) {
      for (let t = -Math.PI / 2; t < Math.PI / 2; t += 0.006)
        interval(s * (straight / 2 + r * Math.cos(t)), r * Math.sin(t))
      for (let u = 0; u <= straight / 2; u += 0.25) interval(s * u, -r)
    }
  }
  for (let u = -27; u < 13; u += 0.2) interval(u, 48.3)
  expect(count).toBeGreaterThan(13000)
})
test('three banks face the track and tall palms frame the west finish view', () => {
  const { trees, seats, blocked } = mockField()
  expect(seats).toHaveLength(3)
  for (const [x, z, , , d, yaw] of seats) {
    expect(z).toBeLessThan(462)
    expect(Math.cos(yaw)).toBeGreaterThan(0.99)
    expect(blocked(x, z + d / 2 + 0.9)).toBe(false)
  }
  expect(
    trees.filter(([x, z, k, h]) => k === 1 && z > 548 && x < -140 && h > 18).length,
  ).toBeGreaterThanOrEqual(6)
})
test('floodlighting reaches the straight while the fixtures and mat block riding', () => {
  const { blocked, fixtures, ground } = mockField()
  for (const [x, z] of [
    [-175.8, 460.6],
    [-121.1, 459.95],
    [-66.4, 459.35],
    [-176.1, 548.5],
    [-148.9, 548],
    [-94.9, 547.5],
    [-108, 557.55],
  ])
    expect(blocked(x, z)).toBe(true)
  const texture = lightMap(fixtures, ground, [], true)
  const n = texture.userData.window.z
  const read = (x, z) =>
    lightTexel(texture, Math.floor((0.5 + x / 2000) * n), Math.floor((0.5 - z / 2000) * n), 0)
  expect(read(-135, 538)).toBeGreaterThan(16)
  expect(read(-111, 433)).toBe(0)
  texture.dispose()
})
