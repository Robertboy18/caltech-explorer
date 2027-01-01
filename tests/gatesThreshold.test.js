import { expect, test } from 'vitest'
import { oliveLabFace, oliveEntries } from '../src/world/galcit/oliveLabs'

import { flightBlocked } from '../src/gameplay/navigation'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { grid, survey } from './terrainFixture'
import { roofSamples } from './roofSamples'
import { isWindow, reflects } from '../src/materials/glazing'
import { passableStep } from '../src/gameplay/motion'

const length = 63.8,
  pitch = length / 17
const primary = 5.5 * pitch,
  secondary = 54.935,
  formerSecondary = 12.5 * pitch
const boxes = [],
  planes = []
oliveLabFace(
  { code: '044', base: 0, h: 12 },
  0,
  length,
  (u, v, w, h, d, color) => planes.push({ u, v, w, h, d, color }),
  (u, v, w, h, d, depth, color) => boxes.push({ u, v, w, h, d, depth, color }),
)

test('the south pair has a split transom, two solid feet and recessed lower panels', () => {
  const glass = planes.filter(p => p.color === '#333842' && Math.abs(p.u+p.w/2-primary) < 1.08)
  const transom = glass.filter(p => p.v > 2.7 && p.v + p.h < 3.46)
  expect(transom).toHaveLength(3)
  const central = transom.find(p => Math.abs(p.u+p.w/2-primary) < .01)
  expect(central.w).toBeCloseTo(1.44)
  expect(central.h).toBeGreaterThan(.48)
  for (const s of [-1,1]) {
    const x = primary + s*.914
    const strips = glass.filter(p => Math.abs(p.u+p.w/2-x) < .01)
    expect(strips).toHaveLength(2)
    const lower = strips.find(p => p.v < 2)
    expect(lower.v - .765).toBeGreaterThan(.22)
    expect(lower.v + lower.h).toBeCloseTo(2.78)
    const bars = planes.filter(p => Math.abs(p.u+p.w/2-x) < .01 &&
      p.v > lower.v && p.v < 2.78 && p.h < .04)
    expect(bars).toHaveLength(5)
    const leaf = primary + s*.363
    const inset = boxes.find(p => Math.abs(p.u-leaf)<.01 && p.v < 1.35 &&
      p.w > .47 && p.w < .55 && p.h < .42 && p.h > .31)
    expect(inset).toBeDefined()
    const lip = boxes.filter(p => Math.abs(p.u-leaf)<.01 && p.v < 1.5 &&
      p.w >= inset.w && p.w < .6 && p.h < .04 && p.d > inset.d)
    expect(lip).toHaveLength(2)
  }
})

test('the rendered pendant has a continuous round diffuser, end caps and a luminous underside', () => {
  const turned = []
  oliveLabFace({code:'044',base:0,h:12}, 0, length, () => {}, () => {},
    (u,v,w,h,d,color) => turned.push({u,v,w,h,d,color}))
  const lens = turned.find(p => p.h > 1 && p.w > .24 && p.color === '#fff3d4')
  expect(lens).toBeDefined()
  const rims = turned.filter(p => p.w > lens.w && p.h < .04)
  expect(rims).toHaveLength(7)
  const cups = turned.filter(p => p.w > lens.w && p.h > .04)
  expect(cups).toHaveLength(2)
  expect(turned.every(p => Math.abs(p.u-primary)<.001 && Math.abs(p.d-.315)<.001)).toBe(true)
  const base = cups.find(p => p.v < lens.v)
  const underside = turned.find(p => p.h < .04 && p.w > .2 && p.w < lens.w)
  expect(underside.v-underside.h/2).toBeLessThan(base.v-base.h/2)
  expect(underside.v+underside.h/2).toBeGreaterThan(base.v-base.h/2)
})

test('the shortened astragal ends flush underneath the main transom rail', () => {
  const center = boxes.filter(p => Math.abs(p.u-primary) < .001)
  const rail = center.find(p => p.v > 2.78 && p.v < 2.84 && p.w > 2)
  const upright = center.find(p => p.v < 2 && p.h > 1.98 && p.w < .04)
  expect(upright.v + upright.h/2).toBeCloseTo(rail.v - rail.h/2,4)
  expect(upright.v - upright.h/2).toBeCloseTo(.789,4)
})

test('only the cut lights reflect the sky, never the painted door or its kick plates', () => {
  const backing = planes.find(p => p.w >= 2 && p.v >= .76 && p.v < 1 &&
    p.h > 2 && Math.abs(p.u+p.w/2-primary) < .01)
  expect(backing).toBeDefined()
  expect(isWindow(reflects(backing.color))).toBe(false)
  const leaves = planes.filter(p => p.v > 1.5 && p.v < 1.6 && p.w > .5 &&
    Math.abs(p.u+p.w/2-primary) < .4)
  expect(leaves).toHaveLength(2)
  for (const leaf of leaves) expect(isWindow(reflects(leaf.color))).toBe(true)
})

test('the built Gates lamp and suspension survive the distant index without the thin bands', () => {
  const {o,wall} = roofSamples('044')
  const count = { rod: 0, glass: 0, ring: 0 }
  const far = { ...count }
  let suspensionBottom = Infinity
  const cut = new Uint8Array(wall.count)
  for (let i=0; i<wall.trim.length; i+=2) cut.fill(1,wall.trim[i],wall.trim[i+1])
  for (let i=0; i<wall.count; i++){
    const x=wall.p[3*i]-57.11, y=wall.p[3*i+1]-o.base, z=wall.p[3*i+2]-76.165
    if (Math.hypot(x,z) > .19 || y < 4.39 || y > 7.54) continue
    if (!cut[i] && y > 5.6 && Math.abs(Math.hypot(x,z)-.012)<.004)
      suspensionBottom = Math.min(y,suspensionBottom)
    // Check both ends of the rod even where it enters the diffuser.
    const h = Math.abs(y - 5.044)
    const rod = y > 7.52 || Math.abs(y - 5.644) < .001
    if (!rod && h > .606) continue
    const part = rod ? 'rod' : Math.abs(h-.6055)<.001 ? 'glass' : 'ring'
    count[part]++
    if (!cut[i]) far[part]++
  }
  expect(count.rod).toBeGreaterThan(0)
  expect(count.ring).toBeGreaterThan(0)
  expect(far.ring).toBe(0)
  expect(far.glass).toBeGreaterThan(6)
  expect(far.rod).toBeGreaterThan(0)
  expect(suspensionBottom).toBeLessThanOrEqual(5.044+1.211/2+.0001)
})

test('both doors, side lights and transom draw light from the same lobby at night', () => {
  const {o,wall} = roofSamples('044')
  const lights = wall.lamps.filter(([i]) => {
    const x=wall.p[3*i]-57.11, y=wall.p[3*i+1]-o.base, z=wall.p[3*i+2]-75.85
    return Math.abs(x)<1.1 && Math.abs(z+.427)<.01 && y>.77 && y<3.4
  })
  expect(lights).toHaveLength(7)
  const power = lights[0][2]
  expect(power).toBeGreaterThan(0)
  expect(lights.every(([,n,k])=>n===6 && k===power)).toBe(true)
})

const near = (a, b) => Math.abs(a - b) < 0.001
const windowAt = (u, v) =>
  boxes.some((p) => near(p.u, u) && near(p.v, v) && near(p.w, 1.33) && near(p.h, 2))
const wallLights = (u, floor, w) =>
  boxes.filter(
    (p) =>
      p.color === '#bb9455' && near(p.v, floor + 2.12) && near(Math.abs(p.u - u), w / 2 + 0.67),
  )

test('the tall bay and pendant replace only the second-floor window and lights at the Gates–Thomas primary door', () => {
  for (let j = 0; j < 17; j++) {
    const u = (j + 0.5) * pitch
    expect(windowAt(u, 6.32), String(j)).toBe(j !== 5)
    expect(windowAt(u, 9.72), String(j)).toBe(true)
  }
  expect(wallLights(primary, 0.78, 2.22)).toHaveLength(0)
  expect(wallLights(secondary, 0.11, 1.64)).toHaveLength(2)
  expect(wallLights(formerSecondary, 0.18, 1.64)).toHaveLength(0)

  const jambs = boxes.filter(
    (p) => near(p.h, 3.3) && near(p.v, 6) && near(Math.abs(p.u - primary), 1.2),
  )
  expect(jambs).toHaveLength(2)
  expect(
    planes.some((p) => near(p.u + p.w / 2, primary) && near(p.h, 3) && p.color === '#2a231e'),
  ).toBe(true)
  expect(
    boxes.some((p) => near(p.u, primary) && near(p.v, 6) && near(p.w, 2.04) && near(p.h, 2.89)),
  ).toBe(true)

  const pendant = boxes.filter(
    (p) =>
      Math.abs(p.u - primary) < 0.2 &&
      p.d >= 0.3 &&
      p.w >= 0.03 &&
      p.v > 4 &&
      p.v < 7 &&
      ['#3a3028', '#4b3e31'].includes(p.color),
  )
  const bottom = Math.min(...pendant.map((p) => p.v - p.h / 2))
  const top = Math.max(...pendant.map((p) => p.v + p.h / 2))
  expect(top - bottom).toBeCloseTo(1.3)

  // The glazed double entrance stays at the stair head.
  expect(
    boxes.some(
      (p) => near(p.u, primary) && near(p.v, 2.1) && near(p.w, 2.22) && p.color === '#302322',
    ),
  ).toBe(true)
  for (const s of [-1, 1])
    expect(boxes.some((p) => near(p.u, primary + s * 0.555) && near(p.v, 2.7))).toBe(true)
})

test('the main entrance is recessed from the continuous wall, with a glazed pair and a ribbed light', () => {
  expect(
    planes.some(
      (p) => p.d === 0 && p.u < primary && p.u + p.w > primary && p.v < 6.7 && p.v + p.h > 1,
    ),
  ).toBe(false)
  expect(
    boxes.some((p) => p.u === primary && p.v < 3.1 && p.w > 2 && p.d + p.depth / 2 < -0.2),
  ).toBe(true)
  for (const sign of [-1, 1]) {
    const glazing = planes.filter(
      (p) =>
        p.color === '#333842' &&
        p.v < 2 &&
        p.v + p.h > 2 &&
        (p.u + p.w / 2 - primary) * sign > 0 &&
        Math.abs(p.u + p.w / 2 - primary) < 0.98,
    )
    expect(glazing.length).toBeGreaterThan(0)
  }
  const rings = boxes.filter(
    (p) =>
      Math.abs(p.u - primary) < 0.01 && p.v > 4 && p.v < 6 && p.w > 0.2 && p.w < 0.4 && p.h < 0.045,
  )
  expect(rings.length).toBeGreaterThanOrEqual(5)
  expect(boxes.some((p) => p.u === primary && p.v > 4 && p.v < 6 && p.color === '#fff3d4')).toBe(
    true,
  )
})

test('the paths meet all five Gates rises on both sides and the centre of the climb', () => {
  const steps = stepIndex()
  const y = grid.elevation(57.11, 75.85)
  oliveEntries(
    { steps, box() {}, shape() {}, tread: (...args) => steps.add(...args) },
    grid.elevation,
  )
  const grade = walkingSurface(survey, grid.elevation, steps)
  for (let i = -20; i <= 20; i++) {
    const x = 57.11 + i / 10
    let prev = grade(x, 80.9),
      rises = 0
    for (let j = 1; j <= 400; j++) {
      const z = 80.9 - j / 100,
        next = grade(x, z)
      if (next - prev > 0.1) rises++
      if (!passableStep(prev, next) || !passableStep(next, prev))
        throw new Error('curb at ' + [x, z, prev, next])
      prev = next
    }
    expect(rises).toBe(5)
    expect(prev - y).toBeCloseTo(0.765)
  }
})

test('the pendant hangs across the sill and the newel blocks protect the stair sides', () => {
  const opening = planes.find(
    (p) => near(p.u + p.w / 2, primary) && p.v > 4 && p.w > 1.8 && p.color === '#333842',
  )
  expect(opening.h).toBeLessThan(2.1)
  expect(opening.v).toBeGreaterThan(4.95)
  const steps = stepIndex()
  oliveEntries(
    { steps, box() {}, shape() {}, tread: (...args) => steps.add(...args) },
    grid.elevation,
  )
  const y = grid.elevation(57.11, 75.85)
  for (const s of [-1, 1]) {
    expect(steps.solids.hits(57.11 + s * 3.33, 78.44, 0.1, y, y + 1.7)).toBe(true)
    expect(steps.solids.hits(57.11 + s * 2, 78.44, 0.28, y, y + 1.7)).toBe(false)
  }
})

test('flight clears the approach but cannot enter the banded pendant', () => {
  const steps = stepIndex()
  oliveEntries(
    { steps, box() {}, shape() {}, tread: (...args) => steps.add(...args) },
    grid.elevation,
  )
  const grade = walkingSurface(survey, grid.elevation, steps)
  const hit = (z, y) =>
    !!flightBlocked(
      () => false,
      () => false,
      grade,
      57.11,
      z,
      y,
    )
  const base = grid.elevation(57.11, 75.85)
  for (const h of [4.56, 5.59, 6.9]) {
    expect(hit(76.165, base + h)).toBe(true)
    expect(hit(76.825, base + h)).toBe(false)
  }
  expect(hit(76.165, base + 3.05)).toBe(false)
})
