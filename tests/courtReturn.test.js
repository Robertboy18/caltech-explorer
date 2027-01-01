import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { createContacts } from '../src/gameplay/contacts'
import { canRide } from '../src/gameplay/motion'
import { obstruction } from '../src/gameplay/navigation'
import { diningCourt } from '../src/world/grounds/plazas'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { grid, survey } from './terrainFixture'

const height = grid.elevation
const start = [132.11, 10.13]
const joint = [136.768, 14.008]
const center = [133.26, 16.13]
const arcSpans = 11
const length = Math.hypot(joint[0] - start[0], joint[1] - start[1])
const along = [(joint[0] - start[0]) / length, (joint[1] - start[1]) / length]
// Position beside the outer face. Positive offsets are out on the walk.
const beside = (distance, out) => [
  start[0] + along[0] * distance + along[1] * out,
  start[1] + along[1] * distance - along[0] * out,
]
const empty = () => false

function fixture() {
  const steps = stepIndex(),
    contacts = createContacts(),
    quads = []
  steps.shrubs = []
  const mesh = {
    steps,
    contacts,
    box() {},
    cyl() {},
    shape() {},
    tread: steps.add,
    quad(...args) {
      quads.push(args)
    },
  }
  diningCourt(mesh, height)
  const ground = Object.assign(walkingSurface(survey, height, steps), { contacts })
  const walk = (x, z) => obstruction(empty, empty, ground, x, z)
  const ride = (x, z, wheel) => obstruction(empty, empty, ground, x, z, undefined, !wheel, wheel)
  const byPlanter = ([x, , z]) => x > 131 && x < 138 && z > 9 && z < 21
  const faces = (colour) =>
    quads
      .map((q) => (q[4] === colour ? q.slice(0, 4) : []))
      .filter((q) => q.length && q.every(byPlanter))
  return { contacts, ground, walk, ride, faces }
}
const { contacts, ground, walk, ride, faces } = fixture()
const outer = faces('#a8917e'),
  tops = faces('#c6ac93'),
  inner = faces('#958073'),
  caps = faces('#98795f'),
  soil = faces('#796045')

function near([x, , z], [u, v]) {
  expect(x).toBeCloseTo(u, 3)
  expect(z).toBeCloseTo(v, 3)
}

test('a straight return meets the first section of the unchanged planter arc', () => {
  expect(length).toBeCloseTo(6.06, 2)
  const straight = tops.slice(0, -arcSpans),
    arc = tops.slice(-arcSpans)
  expect(straight.length).toBeGreaterThan(0)
  near(straight[0][0], start)
  near(straight.at(-1)[1], joint)
  for (const [p, q] of straight)
    for (const [x, , z] of [p, q])
      expect((x - start[0]) * along[1] - (z - start[1]) * along[0]).toBeCloseTo(0, 3)
  // The bed and the thickness of the wall lie southwest of the outer face.
  near(straight[0][3], beside(0, -0.26))
  for (const [i, [p, q, r, s]] of arc.entries())
    for (const [point, radius, step] of [
      [p, 4.1, i],
      [q, 4.1, i + 1],
      [r, 3.84, i + 1],
      [s, 3.84, i],
    ]) {
      const t = -0.544 + step * 0.174
      near(point, [center[0] + radius * Math.cos(t), center[1] + radius * Math.sin(t)])
    }
})

test('the rim is continuous, with caps only at its two open ends', () => {
  for (const strip of [outer, tops, inner]) {
    expect(strip).toHaveLength(tops.length)
    for (let i = 1; i < strip.length; i++) {
      expect(strip[i][0]).toEqual(strip[i - 1][1])
      expect(strip[i][3]).toEqual(strip[i - 1][2])
    }
  }
  for (const [i, top] of tops.entries()) {
    expect(outer[i][3]).toEqual(top[0])
    expect(inner[i][0]).toEqual(top[3])
  }
  expect(caps).toHaveLength(2)
  expect(caps[0]).toEqual([outer[0][0], tops[0][0], tops[0][3], inner[0][3]])
  expect(caps[1]).toEqual([outer.at(-1)[1], tops.at(-1)[1], tops.at(-1)[2], inner.at(-1)[2]])
})

test('the return follows the grade between its sections', () => {
  for (const [i, [p, q, r, s]] of outer.slice(0, -arcSpans).entries()) {
    for (const [a, b, rise] of [
      [p, q, -0.055],
      [s, r, 0.318],
      [tops[i][3], tops[i][2], 0.318],
      [inner[i][3], inner[i][2], 0.255],
    ])
      for (let j = 0; j <= 10; j++) {
        const [x, y, z] = a.map((value, k) => value + ((b[k] - value) * j) / 10)
        // The base starts 55 mm below grade, so a larger error opens a gap.
        expect(Math.abs(y - height(x, z) - rise), `${x},${z}`).toBeLessThan(0.055)
      }
  }
})

test('the soil stays joined to the old center and to the inside of the return', () => {
  const [x, , z] = soil[0][0]
  expect([x, z]).toEqual(center)
  for (const quad of soil) expect(quad[0]).toEqual(soil[0][0])
  for (let i = 1; i < soil.length; i++) expect(soil[i][1]).toEqual(soil[i - 1][3])
  const lip = soil.flatMap((quad) => quad.slice(1))
  for (const [, , q, p] of inner) {
    expect(lip).toContainEqual(p)
    expect(lip).toContainEqual(q)
  }
})

test('the angled return is solid along its length and clear beyond both faces', () => {
  for (let i = 0; i <= 60; i++) {
    const distance = 0.03 + ((length - 0.06) * i) / 60
    const [x, z] = beside(distance, -0.13),
      y = height(x, z)
    expect(contacts.hits(x, z, 0.01, y + 0.1, y + 0.2), `${x},${z}`).toBe(true)
    expect(contacts.hits(x, z, 0.01, y + 0.45, y + 0.6)).toBe(false)
    expect(walk(x, z)).toBeTruthy()
    expect(ride(x, z, true)).toBeTruthy()
    // A reversed yaw would leave these faces and block the open walk.
    for (const out of [0.03, -0.31]) {
      const [u, v] = beside(Math.min(distance, length - 0.4), out)
      expect(contacts.hits(u, v, 0.01, y + 0.1, y + 0.2), `${u},${v}`).toBe(false)
    }
    expect(walk(...beside(distance, 1))).toBeFalsy()
  }
  expect(walk(...beside(-0.8, -0.13))).toBeFalsy()
})

test('the existing arc keeps its contacts without a gap at the joint', () => {
  for (let i = 0; i <= 100; i++) {
    const t = -0.54 + (1.9 * i) / 100
    const x = center[0] + 3.97 * Math.cos(t),
      z = center[1] + 3.97 * Math.sin(t),
      y = height(x, z)
    expect(contacts.hits(x, z, 0.02, y + 0.1, y + 0.2), String(t)).toBe(true)
  }
})

test('the Browne walk passes outside the return on foot and by bicycle', () => {
  const source = data.paths[68][0],
    line = alignPaths(data.paths)[68][0]
  expect(line).toHaveLength(source.length + 2)
  expect(line[0]).toEqual(source[0])
  expect(line.slice(1, 4)).toEqual([
    [135.6, 11.02],
    [137.5, 12.97],
    [141.6, 12.97],
  ])
  for (const route of [line.slice(0, 4), line.slice(0, 4).reverse()]) {
    let heading
    for (const [i, [u, v]] of route.slice(1).entries()) {
      const [x, z] = route[i],
        yaw = Math.atan2(u - x, z - v),
        count = Math.ceil(Math.hypot(u - x, v - z) / 0.08)
      // Turn in place at each bend, as the route follower does.
      if (heading !== undefined) {
        const turn = Math.atan2(Math.sin(yaw - heading), Math.cos(yaw - heading))
        for (let j = 0; j <= 12; j++)
          expect(canRide(x, z, heading + (turn * j) / 12, ground, ride), `${x},${z}`).toBe(true)
      }
      for (let j = 0; j <= count; j++) {
        const a = x + ((u - x) * j) / count,
          b = z + ((v - z) * j) / count
        expect(walk(a, b), `walk ${a},${b}`).toBeFalsy()
        expect(canRide(a, b, yaw, ground, ride), `ride ${a},${b}`).toBe(true)
      }
      heading = yaw
    }
  }
})

test('the shared walk turns around the straight wall', async () => {
  const { staticBlock, arrivalBlock } = await import('../rooms/playfield')
  for (let i = 1; i < 12; i++) {
    const t = i / 12
    const x = start[0] + (joint[0] - start[0]) * t - 0.083
    const z = start[1] + (joint[1] - start[1]) * t + 0.1
    expect(staticBlock(x, z), [x, z].join()).toBe(true)
  }
  for (const [x, z] of [
    [135.6, 11.02],
    [137.5, 12.97],
    [141.6, 12.97],
  ]) {
    expect(arrivalBlock(x, z)).toBe(false)
    expect(arrivalBlock(x, z, true)).toBe(false)
  }
})

test('the exposed soil meets the terrain before either end of the rim is walkable', () => {
  const hub = soil[0][0]
  for (const lip of [soil[0][1], soil.at(-1).at(-1)]) {
    // Cap the free edge to the ground so it doesn't hang over the path.
    const side = faces('#705840').find((q) => q.includes(lip))
    expect(side).toBeDefined()
    const [a, b, c] = side
    expect(a).toEqual(lip)
    expect(b).toEqual(hub)
    expect(c[1]).toBeLessThan(height(c[0], c[2]))
    for (let i = 0; i <= 100; i++) {
      const [x, y, z] = lip.map((p, j) => p + ((hub[j] - p) * i) / 100)
      if (!walk(x, z)) expect(y - height(x, z), [x, z].join()).toBeLessThan(0.04)
    }
  }
})

test('the return and its narrow verge stay free of procedural plants', async () => {
  const { plantingMask } = await import('../src/world/grounds/planting')
  const mask = plantingMask({ ...data, paths: alignPaths(data.paths) })
  for (const [x, z] of [
    [131.7, 10.84],
    [133.43, 12.83],
    [135.15, 13.8],
    [121.22, 2.79],
  ])
    expect(mask(x, z, 0.18), [x, z].join()).toBeTruthy()
})
