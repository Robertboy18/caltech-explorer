import { bikes } from '../src/world/athenaeum/east'
import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { deckBarrier, deckGrade, fence, lanes } from '../src/world/athletics/aquatics'
import { parks, parkingBarrier } from '../src/world/grounds/parking'
import { plantingMask } from '../src/world/grounds/planting'
import { inside, move, occupied, bounds } from '../src/gameplay/geo'

const blocked = plantingMask(data)

test('tree mask covers the width of roads, cycle lanes, paths and driveways', () => {
  const samples = data.paths.flatMap(([p, w]) =>
    p.slice(1).map(([x, z], i) => {
      const [a, b] = p[i],
        len = Math.hypot(x - a, z - b) || 1
      return [
        (x + a) / 2 + ((z - b) * w * 0.49) / len,
        (z + b) / 2 - ((x - a) * w * 0.49) / len,
      ]
    }),
  )
  expect(samples.length).toBeGreaterThan(1000)
  expect(samples.every(([x, z]) => blocked(x, z))).toBe(true)
  const surfaces = data.surfaces.filter(([k]) =>
    ['Road', 'Driveway', 'Path'].includes(k),
  )
  expect(surfaces.every(([, p]) => p.every(([x, z]) => blocked(x, z)))).toBe(
    true,
  )
  expect(blocked(-40.4, -230)).toBe(false) // planted island, Lot 11
})

test('an enclosed level deck joins both gyms and keeps approaches open', () => {
  const gyms = data.buildings
    .filter((b) => ['003', '001'].includes(b.code))
    .map((b) => ({ ...b, bounds: bounds(b.p), top: b.h }))
  const wall = (x, z) => deckBarrier(x, z) || occupied(gyms, x, z)
  for (const [x] of lanes) expect(deckGrade(x, 429, 0)).toBeCloseTo(-3.94)
  for (const [x, z, X, Z, kind] of fence) {
    for (let k = 0; k <= 20; k++) {
      const u = x + ((X - x) * k) / 20,
        v = z + ((Z - z) * k) / 20
      expect(deckBarrier(u, v)).toBe(true)
      expect(deckBarrier(u, v, 7)).toBe(false)
    }
    if (kind === 'gate') {
      const dir = z < 420 ? 1 : -1
      for (const pad of [0.28, 1.02]) {
        const p = { x: (x + X) / 2, z: z - dir * 3 }
        move(p, 0, dir * 9, (a, b) => deckBarrier(a, b, 0, pad), pad < 1)
        expect((z - p.z) * dir).toBeGreaterThan(pad)
      }
    }
  }
  for (let x = -170; x <= -115; x += 0.25) {
    // North piers surveyed behind the walkway and border, aligned to B23.
    expect(!!wall(x, 415.04)).toBe(true)
    expect(!!wall(x, 413.48)).toBe(false)
    expect(!!wall(x, 449.8)).toBe(true)
    expect(!!wall(x, 411)).toBe(false)
  }
  expect(deckBarrier(...points[26].walk, 0, 1.02)).toBe(false)
})

test('parked cars fit surfaced lots with clear aisles, vacancies and planting islands', () => {
  const all = parks.flatMap((l) => l.cars)
  expect(all.length).toBeGreaterThan(200)
  for (const name of [6, 10, 11, 12, 14]) {
    const lot = parks.find((l) => l.name === 'Parking Lot ' + name)
    expect(lot.cars.length).toBeGreaterThan(5)
    expect(lot.bays.length).toBeGreaterThan(lot.cars.length)
  }
  for (const { ring, holes, cars } of parks) {
    for (const { x, z, angle } of cars) {
      expect(parkingBarrier(x, z, 0, 0.25)).toBe(true)
      expect(parkingBarrier(x, z, 3, 0.25)).toBe(false)
      expect(blocked(x, z)).toBe(true)
      for (const u of [-0.91, 0.91])
        for (const v of [-2.26, 2.26]) {
          const a = x + Math.cos(angle) * u - Math.sin(angle) * v,
            b = z + Math.sin(angle) * u + Math.cos(angle) * v
          expect(
            inside(ring, a, b) && !holes.some((h) => inside(h, a, b)),
          ).toBe(true)
        }
    }
  }
  for (const a of all)
    for (const b of all) {
      if (a === b || Math.hypot(a.x - b.x, a.z - b.z) > 5) continue
      const reach = (v, t) =>
        Math.abs(Math.cos(v.angle - t)) * 0.91 +
        Math.abs(Math.sin(v.angle - t)) * 2.26
      const separate = [a.angle, b.angle].some((t) =>
        [t, t + Math.PI / 2].some(
          (v) =>
            Math.abs((a.x - b.x) * Math.cos(v) + (a.z - b.z) * Math.sin(v)) >
            reach(a, v) + reach(b, v),
        ),
      )
      expect(separate, JSON.stringify([a, b])).toBe(true)
    }
})

test('parked bikes have solid frames and spokes in the correct plane', () => {
  const colors = new Set()
  const batch = {
    cyl() {},
    shape() {},
    box(x, y, z, w, h, d, color, yaw) {
      expect([x,y,z,w,h,d].every(Number.isFinite)).toBe(true)
      if (yaw !== undefined) expect(yaw).toBe(-Math.PI / 2)
      colors.add(color)
    },
  }
  bikes(batch, () => 0, 148, 154)
  for (const color of ['#913834','#6f8793','#394237','#a3aaa9'])
    expect(colors.has(color)).toBe(true)
})

test('planting rows match the exact polygon at bends, band edges and holes', async () => {
  const { plantingRing } = await import('../src/world/grounds/planting')
  let samples = 0
  for (const [, ...rings] of data.surfaces) {
    for (const ring of rings) {
      if (ring.length < 13) continue
      const contains = plantingRing(ring)
      const [l,t,r,b] = bounds(ring)
      const checks = []
      for (let z = Math.floor(t / 6) * 6; z <= b+6; z += 6) {
        for (let i=0; i<=8; i++) checks.push([l+(r-l)*i/8,z])
      }
      for (const [x,z] of ring) checks.push([x,z],[x-.0001,z+.0001])
      for (const [x,z] of checks) {
        samples++
        if (contains(x,z)!==inside(ring,x,z)) throw Error('Planting mismatch at '+x+', '+z)
      }
    }
  }
  expect(samples).toBeGreaterThan(4000)
})
