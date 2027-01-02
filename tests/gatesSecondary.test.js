import { expect, test } from 'vitest'
import { oliveLabFace } from '../src/world/galcit/oliveLabs'

const length = 63.8,
  pitch = length / 17,
  bays = Array.from({ length: 17 }, (_, j) => (j + 0.5) * pitch)
const primary = bays[5],
  former = bays[12],
  secondary = 54.935
// The separately built stair: overall width, cheek width and landing level.
const stair = { x: 91.405, width: 2.53, cheek: 0.24, landing: -1.201 }
const wall = { x: 36.47, base: -1.311 }

function face(edge) {
  const boxes = [],
    planes = []
  oliveLabFace(
    { code: '044', base: wall.base, h: 12 },
    edge,
    length,
    (u, v, w, h, d, color) => planes.push({ u, v, w, h, d, color }),
    (u, v, w, h, d, depth, color) => boxes.push({ u, v, w, h, d, depth, color }),
  )
  return { boxes, planes }
}

const { boxes, planes } = face(0)
const near = (a, b) => Math.abs(a - b) < 0.001
const leaves = (list) => list.filter((p) => p.color === '#302322' && near(p.w, 1.64))
const handles = (list) => list.filter((p) => p.color === '#c19957')
const lamps = (list) => list.filter((p) => p.color === '#bb9455')
const frameAt = (u, v, h) =>
  boxes.some((p) => near(p.u, u) && near(p.v, v) && near(p.w, 1.33) && near(p.h, h))
const covered = (u, v) =>
  planes.some((p) => p.d === 0 && p.u <= u && p.u + p.w >= u && p.v <= v && p.v + p.h >= v)

test('the secondary door stands on the stair landing and its surround fits the stair width', () => {
  const doors = leaves(boxes)
  expect(doors).toHaveLength(1)
  const [door] = doors
  expect(wall.x + door.u).toBeCloseTo(stair.x, 3)
  expect(wall.base + door.v - door.h / 2).toBeCloseTo(stair.landing, 3)
  expect(door.w).toBeLessThan(stair.width - 2 * stair.cheek)

  const surround = boxes.filter(
    (p) => near(p.u, secondary) && p.v < 3 && ['#d6c9b7', '#ede5da'].includes(p.color),
  )
  expect(surround).toHaveLength(2)
  for (const p of surround) {
    expect(p.w).toBeGreaterThan(door.w)
    expect(p.w).toBeLessThan(stair.width)
  }
})

test('the moved door keeps its pair of handles and lamps', () => {
  for (const [parts, offset] of [
    [handles(boxes), 0.09],
    [lamps(boxes), 1.49],
  ]) {
    expect(parts).toHaveLength(2)
    for (const s of [-1, 1]) expect(parts.some((p) => near(p.u, secondary + s * offset))).toBe(true)
  }
})

test('the former door bay is an ordinary window bay with no hole in the wall', () => {
  bays.forEach((u, j) => expect(frameAt(u, 2.96, 2.11), String(j)).toBe(j !== 5 && j !== 14))
  expect(frameAt(former, 0.67, 0.7)).toBe(true)

  const inBay = boxes.filter((p) => Math.abs(p.u - former) < pitch / 2)
  expect([...leaves(inBay), ...handles(inBay), ...lamps(inBay)]).toHaveLength(0)
  // Everything drawn here stands in front of the wall.
  for (const p of inBay) expect(p.d + p.depth / 2).toBeGreaterThan(0)

  for (const center of [former, secondary])
    for (let i = -9; i <= 9; i++)
      for (let v = -1; v < 12; v += 0.5) {
        const opening = center === secondary && Math.abs(i / 5) < 0.82 && v > 0.11 && v < 2.75
        expect(covered(center + i / 5, v)).toBe(!opening)
        if (opening)
          expect(
            leaves(boxes).some(
              (p) => Math.abs(p.u - center - i / 5) <= p.w / 2 && Math.abs(p.v - v) <= p.h / 2,
            ),
          ).toBe(true)
      }
  // The same probe does find the real opening at the primary door.
  expect(covered(primary, 3)).toBe(false)
})

test('every upper window stays centred on its bay, including the one above the moved door', () => {
  bays.forEach((u, j) => {
    expect(frameAt(u, 6.32, 2), String(j)).toBe(j !== 5)
    expect(frameAt(u, 9.72, 2), String(j)).toBe(true)
  })
})

test('the belt course breaks evenly around the moved door and stops clear of its lamps', () => {
  const belts = boxes
    .filter((p) => near(p.v, 1.87) && near(p.h, 0.12))
    .map((p) => [p.u - p.w / 2, p.u + p.w / 2])
    .sort((a, b) => a[0] - b[0])
  expect(belts[0][0]).toBeCloseTo(0)
  expect(belts.at(-1)[1]).toBeCloseTo(length)
  const gaps = belts
    .slice(1)
    .map(([left], k) => [belts[k][1], left])
    .filter(([a, b]) => Math.abs(b - a) > 0.001)
  expect(gaps).toHaveLength(2)
  gaps.forEach(([a, b], k) => {
    expect((a + b) / 2).toBeCloseTo([primary, secondary][k], 3)
    expect(b - a).toBeCloseTo(pitch, 3)
  })
  for (const p of lamps(boxes)) {
    expect(p.u - p.w / 2).toBeGreaterThan(gaps[1][0])
    expect(p.u + p.w / 2).toBeLessThan(gaps[1][1])
  }
})

test('the other Gates–Thomas walls do not gain a door', () => {
  const other = face(3).boxes
  expect([...leaves(other), ...handles(other), ...lamps(other)]).toHaveLength(0)
  const belts = other.filter((p) => near(p.v, 1.87) && near(p.h, 0.12))
  expect(belts).toHaveLength(17)
  belts.forEach((p, j) => {
    expect(p.u).toBeCloseTo(bays[j], 3)
    expect(p.w).toBeCloseTo(pitch, 3)
  })
})

test('the doors sit inside a clear recess, between pale returns over the landing', () => {
  const [door] = leaves(boxes)
  expect(door.d + door.depth / 2).toBeLessThan(-0.24)
  for (const s of [-1, 1]) {
    const jamb = boxes.find((p) => near(p.u, secondary + s * 0.91) && p.h > 2.5)
    expect(jamb.d + jamb.depth / 2).toBeGreaterThanOrEqual(-1e-8)
    expect(jamb.d - jamb.depth / 2).toBeLessThan(door.d)
    expect(jamb.v - jamb.h / 2).toBeCloseTo(0.11)
  }
  expect(
    planes.some(
      (p) =>
        p.d > door.d &&
        p.u < secondary + 0.4 &&
        p.u + p.w > secondary - 0.4 &&
        p.v < 1.11 &&
        p.v + p.h > 1.11,
    ),
  ).toBe(false)
})
test('a barred well flanks each side, clear of the stair and both plaques', () => {
  for (const s of [-1, 1]) {
    const bars = planes.filter(
      (p) =>
        near(p.w, 0.022) && p.h > 1 && (p.u - secondary) * s > 1 && (p.u - secondary) * s < 5.3,
    )
    expect(bars).toHaveLength(11)
    for (const p of bars) expect(Math.abs(p.u - secondary)).toBeGreaterThan(1.6)
  }
})
