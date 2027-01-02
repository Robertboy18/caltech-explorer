import { expect, test } from 'vitest'
import campus from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, inside, obscured, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import {
  powellDeck, powellInner, powellPeak, powellProjection, powellRim,
} from '../src/world/wilson/powellPlan'
import { powellRoof } from '../src/world/wilson/powellRoof'
import { streetFace } from '../src/world/wilson/wilsonLabs'
import { equipment } from '../src/world/kit/roofs'
import { grid } from './terrainFixture'
import { batchTop, drawnRoof } from './drawnRoof'
import { roofSamples } from './roofSamples'

const powell = structuredClone(campus.buildings.find(o => o.code === '079'))
placeBuilding(powell, grid.elevation)
const at = buildingIndex([powell])
const drawn = drawnRoof(b => powellRoof(b, powell))

const area = ring => Math.abs(ring.reduce((sum, [x, z], i) => {
  const [X, Z] = ring[(i + 1) % ring.length]
  return sum + x * Z - X * z
}, 0)) / 2

function distance(ring, x, z) {
  return Math.min(...ring.map(([a, c], i) => {
    const [A, C] = ring[(i + 1) % ring.length], u = A - a, v = C - c
    const t = Math.max(0, Math.min(1, ((x - a) * u + (z - c) * v) / (u * u + v * v || 1)))
    return Math.hypot(x - a - t * u, z - c - t * v)
  }))
}

const blocked = (x, z, eye) => Boolean(flightBlocked(at, () => false, grid.elevation, x, z, eye))
const settled = (x, z, eye) => {
  const ground = grid.elevation(x, z)
  return ground + settledAltitude(at, grid.elevation, { x, z, alt: eye - ground })
}

test('the walls stop at the surveyed rim and the top reaches the plant box', () => {
  expect(powell.base + powell.h).toBeCloseTo(powellRim, 9)
  expect(powell.top).toBe(powellPeak)
})

test('the recessed deck keeps a frame of even width inside the walls', () => {
  expect(powellInner).toHaveLength(4)
  for (const [x, z] of powellInner) {
    expect(inside(powell.p, x, z)).toBe(true)
    expect(distance(powell.p, x, z)).toBeGreaterThan(.41)
    expect(distance(powell.p, x, z)).toBeLessThan(.46)
  }
  // The measured plant box and the west slab sit on this outline. Allow
  // 10 cm between the roof returns and the mapped wall.
  for (const x of [100.55, 105, 109.4]) for (const z of [-69.5, -63, -56.15])
    expect(inside(powell.p, x, z)).toBe(true)
  expect(inside(powell.p, 98.9, -58)).toBe(true)
  expect(inside(powell.p, 91.3, -58)).toBe(false)
})

test('the deck, frame top and plant roof cover their plans exactly once', () => {
  const { points, quads, flat } = drawn
  expect(points.length % 3).toBe(0)
  expect([...points, ...quads.flat()].flat().every(Number.isFinite)).toBe(true)
  expect(flat(powellDeck)).toBeCloseTo(area(powellInner), 3)
  expect(flat(powellRim)).toBeCloseTo(area(powell.p) - area(powellInner), 3)
  expect(flat(12.73) + flat(powellPeak)).toBeCloseTo(9.05 * 13.55, 3)
  expect(Math.max(...[...points, ...quads.flat()].map(p => p[1]))).toBe(powellPeak)
  // Every inside edge has a face from the deck to the frame.
  powellInner.forEach(([x, z], i) => {
    const [X, Z] = powellInner[(i + 1) % powellInner.length]
    expect(quads.some(q => q.every(([u, y, v]) =>
      (y === powellDeck || y === powellRim) && ((u === x && v === z) || (u === X && v === Z))))).toBe(true)
  })
})

test('no roof face repeats the facade below the frame top', () => {
  for (const [a, b, c, d] of drawn.quads) {
    if (Math.min(a[1], b[1], c[1], d[1]) >= powellRim) continue
    const along = [0, .5, 1].map(t => distance(powell.p, a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t))
    expect(Math.max(...along)).toBeGreaterThan(.02)
  }
})

test('the sloping projection is a closed slab falling east', () => {
  const slab = drawn.quads.filter(q => q.every(([x, , z]) =>
    (x === 91.2 || x === 99.1) && (z === -60 || z === -56)))
  expect(slab).toHaveLength(6)
  const edges = new Map()
  for (const q of slab) q.forEach((p, i) => {
    const key = [p.join(), q[(i + 1) % 4].join()].sort().join(' ')
    edges.set(key, (edges.get(key) ?? 0) + 1)
  })
  expect(edges.size).toBe(12)
  expect([...edges.values()].every(n => n === 2)).toBe(true)
  const heights = x => [...new Set(slab.flat().filter(p => p[0] === x).map(p => p[1]))].sort((a, b) => b - a)
  expect(heights(91.2)[0]).toBeCloseTo(12.5)
  expect(heights(91.2)[1]).toBeCloseTo(12.15)
  expect(heights(99.1)[0]).toBeCloseTo(10.4)
  expect(heights(99.1)[1]).toBeCloseTo(10.05)
})

test('the centre of the roof is the sunken deck, not a false rim', () => {
  expect(drawn.top(101, -44)).toBe(powellDeck)
  expect(roofAt(powell, 101, -44)).toBe(powellDeck)
  expect(roofAt(powell, 105, -63)).toBe(12.73)
  expect(roofAt(powell, 100.5, -63)).toBe(powellPeak)
  expect(roofAt(powell, 98.9, -58)).toBeCloseTo(12.5 - 2.1 * 7.7 / 7.9)
  expect(roofAt(powell, 93.3, -50)).toBe(powellRim)
})

test('the drawn roof and the roof height agree across the footprint', () => {
  const [l, t, r, d] = powell.bounds
  let columns = 0
  for (let x = l + .113; x < r; x += .47)
    for (let z = t + .117; z < d; z += .53) {
      if (!inside(powell.p, x, z)) continue
      columns++
      expect(roofAt(powell, x, z), `${x},${z}`).toBeCloseTo(drawn.top(x, z), 6)
    }
  expect(columns).toBeGreaterThan(2400)
})

test('a flight rests just above each level and never inside one', () => {
  const [l, t, r, d] = powell.bounds
  for (let x = l + .41; x < r; x += 1.37)
    for (let z = t + .43; z < d; z += 1.49) {
      if (!inside(powell.p, x, z)) continue
      const roof = drawn.top(x, z)
      expect(blocked(x, z, roof + .9), `${x},${z}`).toBe(true)
      expect(blocked(x, z, roof + 1.5), `${x},${z}`).toBe(false)
    }
  // The old generic deck reset this pose from above a five metre gap.
  expect(blocked(101, -44, 11.1)).toBe(false)
  expect(blocked(101, -44, 10)).toBe(true)
  expect(settled(101, -44, 10)).toBeCloseTo(powellDeck + 2)
  expect(blocked(105, -62, 14.95)).toBe(false)
})

test('the west projection only meets flight at roof height', () => {
  const contact = (x, z, bottom, top) => powellProjection(powell, x, z, bottom, top)
  expect(contact(91.4, -58, 11, 13.37)).toBeCloseTo(12.5)
  expect(contact(91, -58, 11, 13.37)).toBeCloseTo(12.5)
  // Walkers, carts and a low pass all remain below it.
  expect(contact(91.4, -58, -.4, 1.86)).toBeUndefined()
  expect(contact(91.4, -58, 9.5, 11.9)).toBeUndefined()
  // A camera reset on top must not make contact again.
  expect(contact(91.4, -58, 12.5, 14.87)).toBeUndefined()
  for (const [x, z] of [[90.9, -58], [91.4, -55.7], [91.4, -60.3], [98, -58]])
    expect(contact(x, z, 11, 13.37)).toBeUndefined()
  expect(blocked(91.4, -58, 10)).toBe(false)
  expect(blocked(91.4, -58, 13.52)).toBe(false)
  expect(blocked(91.4, -58, 12.4)).toBe(true)
  expect(settled(91.4, -58, 12.4)).toBeCloseTo(14.5)
})

test('the generic rack no longer stands on Powell-Booth', () => {
  const parts = []
  equipment({ box: (...args) => parts.push(args), cyl: (...args) => parts.push(args) }, powell)
  expect(parts).toEqual([])
})

function face(code, i, L, h) {
  const boxes = []
  const box = (u, v, w, H) => boxes.push([v - H / 2, v + H / 2])
  streetFace({ cyl() {}, box() {} }, { code, h, base: powell.base, p: powell.p }, i, L,
    () => {}, box, (u, v, s) => [u, v, s], () => 0)
  return { foot: Math.min(...boxes.map(v => v[0])), head: Math.max(...boxes.map(v => v[1])) }
}

test('Powell-Booth sashes and piers stop beneath the lower frame', () => {
  for (const i of [8, 17, 26]) {
    const { head } = face('079', i, 29, powell.h)
    expect(head).toBeLessThan(powell.h - .2)
    expect(head).toBeGreaterThan(powell.h - .5)
  }
  expect(face('079', 8, 29, powell.h).foot).toBeCloseTo(-.11)
})

test('Steele keeps its window heights', () => {
  const { foot, head } = face('081', 7, 29.58, powell.h)
  expect(foot).toBeCloseTo(-.11)
  expect(head).toBeCloseTo(12.9)
})

test('the slab caps an enclosure on the deck, so no part of it floats inside the frame', () => {
  const feet = drawn.quads.filter(q => q.some(p => p[1] === powellDeck) &&
    q.every(([x, , z]) => x >= 93.6 && x <= 99.1 && z > -60 && z < -56))
  expect(feet).toHaveLength(3)
  for (const quad of feet)
    for (const [x, y] of quad)
      if (y !== powellDeck) expect(y).toBeCloseTo(12.5 - 2.1 * (x - 91.2) / 7.9 - .35)
})

test('the whole building draws nothing above the levels flight uses', () => {
  const { wall, glass, extras } = roofSamples('079')
  const top = batchTop(wall, glass, extras)
  const [l, t, r, d] = powell.bounds
  const high = []
  for (let x = l + .463; x < r; x += 1.13)
    for (let z = t + .467; z < d; z += 1.17) {
      if (!inside(powell.p, x, z)) continue
      const drawnTop = top(x, z)
      if (Math.abs(drawnTop - roofAt(powell, x, z)) > .2) high.push([x.toFixed(2), z.toFixed(2), drawnTop.toFixed(2)])
    }
  expect(high).toEqual([])
})

test('a low view cannot pass through the plant box or the slab', () => {
  const along = (x, y, from, to) => obscured(at, { x, y, z: from }, { x, y, z: to })
  expect(along(105, 12.5, -90, -20)).toBe(true)
  expect(along(94, 12.1, -82, -25)).toBe(true)
  // West of the wall only the thin slab is there.
  expect(along(91.7, 12.2, -70, -45)).toBe(true)
  expect(along(91.7, 11.5, -70, -45)).toBe(false)
  expect(along(91.7, 13.2, -70, -45)).toBe(false)
  expect(along(105, 14.5, -90, -20)).toBe(false)
  // A steep line from below still meets it between its two faces.
  expect(obscured(at, { x: 91.7, y: 2, z: -70 }, { x: 91.7, y: 22, z: -46 })).toBe(true)
})

test('the slab shelters the ground under it without closing the path', () => {
  const ground = grid.elevation(91.7, -58)
  expect(at.shelter(91.7, -58, ground)).toBeCloseTo(roofAt(powell, 91.7, -58))
  expect(at(91.7, -58, ground + 1.8)).toBeUndefined()
  expect(at(91.7, -58, 12.2)).toBe(powell)
})
