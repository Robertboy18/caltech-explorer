import { expect, test } from 'vitest'
import source from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, settledAltitude, occupied, roofAt, inside } from '../src/gameplay/geo'
import { flightRoofs } from '../src/world/galcit/flightRoofs'
import { churchFront } from '../src/world/chemistry/chemistry'
import { streetFace } from '../src/world/wilson/wilsonLabs'

const o = structuredClone(source.buildings.find((b) => b.code === '029'))
placeBuilding(o, grid.elevation)
const at = buildingIndex([o])
const dry = grid.elevation
test('Church steps down to two floors at the western edge of the tall entrance', () => {
  for (const [x, z, h] of [
    [-202, 19, 10.42],
    [-190, 16, 10.42],
    [-185, 24, 10.42],
    [-180, 14, 14.72],
    [-132, 20, 14.72],
    [-173, 22, 18.32],
    [-188, 21, 12.29],
  ]) {
    expect(roofAt(o, x, z), [x, z].join()).toBeCloseTo(h, 1)
    expect(occupied([o], x, z, h - 0.03)).toBe(o)
    expect(occupied([o], x, z, h + 0.51)).toBeFalsy()
    const floor = dry(x, z)
    expect(settledAltitude(at, dry, { x, z, alt: h - 0.05 - floor })).toBeCloseTo(h + 2 - floor, 2)
  }
  expect(occupied([o], -199, 21, 13)).toBeFalsy()
})
test('both fields partition the footprint and close the five-metre step', () => {
  const boxes = [],
    faces = []
  flightRoofs(
    {
      vertex() {},
      box(...a) {
        boxes.push(a)
      },
      quad(...p) {
        faces.push(p.slice(0, 4))
      },
      fine(fn) {
        fn()
      },
    },
    o,
  )
  expect(
    faces.some(
      (pts) =>
        pts.every((p) => Math.abs(p[0] + 183.2) < 0.005) &&
        Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1])) > 4.2,
    ),
  ).toBe(true)
  for (const [x, y, z, w, h, d] of boxes)
    expect(Math.min(w, h, d), [x, z].join()).toBeGreaterThan(0)
  for (let x = -213.012; x < -118; x += 0.39)
    for (let z = 7.02; z < 29; z += 0.38) {
      const count = o.lab.fields.filter(({ ring }) => inside(ring, x, z)).length
      if (count !== Number(inside(o.p, x, z))) throw Error('gap or overlap ' + [x, z, count])
    }
})
test('every real low wall ends at the deck and all its glazing stays below it', () => {
  const boxes = [],
    planes = []
  for (const i of [2, 3, 4, 5, 6, 7, 8]) {
    const [x, z] = o.p[i],
      [u, v] = o.p[i + 1],
      L = Math.hypot(u - x, v - z)
    const box = (w, y, W, h) => boxes.push([x + (w * (u - x)) / L, o.base + y + h / 2])
    const plane = (w, y, W, h) => planes.push([x + (w * (u - x)) / L, o.base + y + h])
    const pos = (w, y, t) => [
      x + (w * (u - x) - t * (v - z)) / L,
      o.base + y,
      z + (w * (v - z) + t * (u - x)) / L,
    ]
    const b = { quad() {}, box() {} }
    if (i === 2 || i === 8) churchFront(b, o, i, L, plane, box, pos)
    else streetFace(b, o, i, L, plane, box, pos, dry)
  }
  const low = [...boxes, ...planes].filter(([x]) => x < -183.201)
  expect(low.length).toBeGreaterThan(50)
  expect(Math.max(...low.map((p) => p[1]))).toBeCloseTo(10.42, 2)
  expect(planes.filter(([x]) => x > -180).some((p) => p[1] > 13)).toBe(true)
})

test.each([
  [-200, 12, 11.1],
  [-175, 8, 15.4],
])('flights and saved views respect the projecting coping at %f,%f', async (x, z, y) => {
  const { flightBlocked } = await import('../src/gameplay/navigation')
  const wet = () => false
  expect(inside(o.p, x, z)).toBe(false)
  expect(flightBlocked(at, wet, dry, x, z, y)).toBeTruthy()
  const base = dry(x, z)
  const h = settledAltitude(at, dry, { x, z, alt: y - base })
  expect(base + h).toBeGreaterThanOrEqual(y + 2)
  expect(flightBlocked(at, wet, dry, x, z, h + base)).toBeFalsy()
  expect(flightBlocked(at, wet, dry, x, z, base + 1.8)).toBeFalsy()
})
