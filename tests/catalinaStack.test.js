import { describe, expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, move, obscured, roofAt, settledAltitude } from '../src/gameplay/geo'
import { catalinaBuilding, wingFrame } from '../src/world/catalina/catalina'
import { catalinaRoof } from '../src/world/catalina/catalinaRoof'
import { flightBlocked } from '../src/gameplay/navigation'
import { createContacts } from '../src/gameplay/contacts'
import { grid } from './terrainFixture'

const buildings = structuredClone(data.buildings)
for (const b of buildings) placeBuilding(b, grid.elevation)
const housing = buildings.filter((b) => b.cat)
const at = buildingIndex(housing)

// Survey centres in x east and z south, cap height above the model base,
// and the compass direction of the long side.
const stacks = [
  { cat: 106, center: [-342.45, -97.27], top: 6.61, axis: [Math.SQRT1_2, Math.SQRT1_2] },
  { cat: 111, center: [-341.29, -223.81], top: 6.22, axis: [Math.SQRT1_2, -Math.SQRT1_2] },
  { cat: 116, center: [-344.97, -281.78], top: 6.37, axis: [Math.SQRT1_2, Math.SQRT1_2] },
]
const long = 2.37 / 2,
  short = 1.33 / 2

// The roof planes without a chimney, written out separately from the source.
function plainRoof(w, x, z) {
  const u = (x - w.x) * w.c + (z - w.z) * w.s
  const d = (x - w.x) * w.s - (z - w.z) * w.c
  const left = w.join === -1 ? Infinity : u,
    right = w.join === 1 ? Infinity : w.length - u
  const inset = Math.max(0, Math.min(left, right, d, w.depth - d) + 0.38)
  if (!w.bays) return 2.52 + Math.min(inset * 0.48, 3.12)
  return inset > 2.955 ? 8.4 : 7.92 + inset * 0.524
}

function drawn(o) {
  const quads = []
  const b = { box() {}, quad: (...q) => quads.push(q.slice(0, 4)), contacts: createContacts() }
  catalinaBuilding(b, o)
  return quads
}

// Take the footprint from the drawn cap, so the roof query and collision
// are compared with what a visitor sees.
function stackOf({ cat, top, axis: [c, s] }) {
  const o = housing.find((b) => b.cat === cat)
  const quads = drawn(o)
  const caps = quads.filter((q) => q.every((p) => Math.abs(p[1] - o.base - top) < 0.001))
  expect(caps, String(cat)).toHaveLength(1)
  const [cap] = caps
  const x = cap.reduce((n, p) => n + p[0], 0) / 4,
    z = cap.reduce((n, p) => n + p[2], 0) / 4
  const point = (a, b) => [x + a * c - b * s, z + a * s + b * c]
  return { o, quads, cap, x, z, point }
}

function normal([a, b, c]) {
  const u = b.map((n, i) => n - a[i]),
    v = c.map((n, i) => n - a[i])
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
}

describe.each(stacks)('the stone chimney at $cat', (survey) => {
  const { cat, center, top, axis } = survey

  test('is a closed prism at the surveyed place, size and angle', () => {
    const { o, quads, cap, x, z } = stackOf(survey)
    expect(Math.hypot(x - center[0], z - center[1])).toBeLessThan(0.3)
    const sides = cap.map((p, i) => {
      const q = cap[(i + 1) % 4]
      return [q[0] - p[0], q[2] - p[2]]
    })
    const lengths = sides.map((p) => Math.hypot(...p)).sort((a, b) => a - b)
    for (const [i, n] of [1.33, 1.33, 2.37, 2.37].entries()) expect(lengths[i]).toBeCloseTo(n, 3)
    const [dx, dz] = sides.find((p) => Math.hypot(...p) > 2)
    expect(Math.abs(dx * axis[0] + dz * axis[1]) / 2.37).toBeGreaterThan(0.998)

    const corner = (p) => cap.findIndex((q) => Math.hypot(p[0] - q[0], p[2] - q[2]) < 0.001)
    const walls = quads.filter((q) => q !== cap && q.every((p) => corner(p) >= 0))
    expect(normal(cap)[1]).toBeGreaterThan(0)
    for (const q of walls) {
      const n = normal(q),
        mx = q.reduce((sum, p) => sum + p[0], 0) / 4,
        mz = q.reduce((sum, p) => sum + p[2], 0) / 4
      expect(n[0] * (mx - x) + n[2] * (mz - z)).toBeGreaterThan(0)
    }
    // Every corner runs from the cap down through the sloping shingles.
    for (const [i, [X, , Z]] of cap.entries()) {
      const ys = walls.flatMap((q) => q.filter((p) => corner(p) === i).map((p) => p[1] - o.base))
      expect(Math.max(...ys)).toBeCloseTo(top, 3)
      expect(Math.min(...ys)).toBeLessThanOrEqual(plainRoof(o.catalina, X, Z))
    }
  })

  test('has a turned footprint in the roof query and collision', () => {
    const { o, point } = stackOf(survey)
    let covered = 0,
      open = 0
    for (let a = -2; a <= 2.001; a += 0.1)
      for (let b = -1.5; b <= 1.501; b += 0.1) {
        if (Math.abs(Math.abs(a) - long) < 0.03 || Math.abs(Math.abs(b) - short) < 0.03) continue
        const [x, z] = point(a, b)
        const inside = Math.abs(a) < long && Math.abs(b) < short
        const where = [cat, a.toFixed(2), b.toFixed(2)].join(' ')
        const height = inside ? top : plainRoof(o.catalina, x, z)
        expect(roofAt(o, x, z) - o.base, where).toBeCloseTo(height, 6)
        expect(at(x, z, o.base + top - 0.05)?.cat, where).toBe(inside ? cat : undefined)
        expect(at(x, z, o.base + top + 0.46), where).toBeFalsy()
        if (inside) covered++
        else open++
      }
    expect(covered).toBeGreaterThan(200)
    expect(open).toBeGreaterThan(500)
  })

  test.each(['point','camera'])('stops a level %s but leaves the air beside it open', (probe) => {
    const { o, point } = stackOf(survey)
    const y = o.base + top - 0.05
    const fly = (a) => {
      const [x, z] = point(a, -3),
        [X, Z] = point(a, 3)
      const p = { x, z }
      // The flight camera reserves a metre below the eye.
      const blocked = (x,z) => probe === 'point' ? !!at(x,z,y)
        : !!flightBlocked(at,()=>false,grid.elevation,x,z,y+1)
      move(p, X - x, Z - z, blocked, false)
      return Math.hypot(p.x - x, p.z - z)
    }
    const stop = 3 - short
    expect(fly(0)).toBeLessThanOrEqual(stop)
    expect(fly(0)).toBeGreaterThan(stop - 0.39)
    expect(fly(long + 0.3)).toBeCloseTo(6, 5)
    expect(fly(-long - 0.3)).toBeCloseTo(6, 5)
  })

  test('lifts a settling flight over the cap and only the shingles beside it', () => {
    const { o, point } = stackOf(survey)
    const settle = (a, b) => {
      const [x, z] = point(a, b),
        floor = grid.elevation(x, z)
      const alt = o.base + top - 0.3 - floor
      const eye = floor + settledAltitude(at, grid.elevation, { x, z, alt })
      return { eye: eye - o.base, roof: plainRoof(o.catalina, x, z) }
    }
    expect(settle(0, 0).eye).toBeCloseTo(top + 2, 5)
    const beside = settle(0, short + 0.3)
    expect(beside.eye).toBeCloseTo(Math.max(top - 0.3, beside.roof + 2), 5)
  })

  test('hides a distant sign behind the shaft and not past its end', () => {
    const { o, point } = stackOf(survey)
    const alone = buildingIndex([o])
    const hidden = (a) => {
      const [from, to] = [-40, 40].map((b) => {
        const [x, z] = point(a, b)
        return { x, z, y: o.base + top - 0.05 }
      })
      return obscured(alone, from, to)
    }
    expect(hidden(0)).toBe(true)
    expect(hidden(long + 0.3)).toBe(false)
  })
})

test('apartments and the rest of each common room keep their roof planes', () => {
  expect(housing).toHaveLength(22)
  for (const o of housing) {
    const w = o.catalina,
      stack = stacks.find((s) => s.cat === o.cat)
    const top = stack ? stack.top : 7.92 + 2.955 * 0.524
    expect(o.top - o.base, String(o.cat)).toBeCloseTo(top, 6)
    for (let u = 0.1; u < w.length; u += 0.4)
      for (let d = 0.1; d < w.depth; d += 0.4) {
        const x = w.x + w.c * u + w.s * d,
          z = w.z + w.s * u - w.c * d
        // Half the footprint's diagonal, plus the tolerance on its centre.
        if (stack && Math.hypot(x - stack.center[0], z - stack.center[1]) < 1.7) continue
        const where = [o.cat, u.toFixed(1), d.toFixed(1)].join(' ')
        expect(roofAt(o, x, z) - o.base, where).toBeCloseTo(plainRoof(w, x, z), 6)
      }
  }
})

test('the common rooms have three banks of slots with parcel doors below, clear of the entry', () => {
  for (const o of housing.filter(o=>!o.catalina.bays)) {
    const w=o.catalina
    const units=[], lockers=[], doors=[]
    const project=([x,y,z])=>[(x-w.x)*w.c+(z-w.z)*w.s,y,(z-w.z)*w.c-(x-w.x)*w.s]
    catalinaBuilding({
      contacts:createContacts(), box(){},
      quad(a,b,c,d,color) {
        const points=[project(a),project(c)]
        if (color==='#c9c6bc') units.push(points)
        if (color==='#8f8c85') lockers.push(points)
        if (color==='#664732') doors.push(points)
      },
    },o,grid.elevation)
    expect(units).toHaveLength(3)
    expect(lockers).toHaveLength(6)
    expect(doors).toHaveLength(2)
    for (const [[x,y,z],[right]] of units) {
      expect(z).toBeLessThan(0)
      expect(z).toBeGreaterThan(-.26)
      expect(right-x).toBeGreaterThan(.4)
      expect(lockers.filter(([[u], [,h]])=>Math.abs(u-x)<.001 && h<y)).toHaveLength(2)
      expect(doors.every(([[u]])=>u>right)).toBe(true)
    }
  }
})

test('cool gray and ochre fieldstone stays in the near mesh and beneath the cap', () => {
  for (const o of housing.filter(o=>!o.catalina.bays)) {
    const facing=[]
    let detail=false
    const batch = {
      contacts:createContacts(), box(){},
      fine(draw) {detail=true; draw(); detail=false},
      quad(a,b,c,d,color) { if (detail) facing.push({points:[a,b,c,d],color}) },
    }
    catalinaRoof(batch,wingFrame(batch,o))
    expect(facing.length).toBeGreaterThan(40)
    expect(facing.length).toBeLessThan(160)
    expect(new Set(facing.map(f=>f.color)).size).toBeGreaterThanOrEqual(4)
    for(const {points} of facing) {
      expect(normal(points)[1]).toBeCloseTo(0,5)
      for(const [,y] of points) expect(y).toBeLessThan(o.top-.085)
    }
  }
})

test('mail and parcel hardware drops out with the other small fittings', () => {
  const handles=[]
  let detail=false
  const batch={
    box(){}, contacts:createContacts(),
    fine(draw){detail=true;draw();detail=false},
    quad(a,b,c,d,color) {
      if (!detail) return
      const width=Math.hypot(b[0]-a[0], b[2]-a[2])
      if (width < .1 && c[1]-a[1]<.1) handles.push(width)
    },
  }
  catalinaBuilding(batch,housing.find(o=>o.cat===106),grid.elevation)
  expect(handles.filter(w=>w<.06).length).toBeGreaterThanOrEqual(36)
  expect(handles.filter(w=>w>.06)).toHaveLength(6)
})
