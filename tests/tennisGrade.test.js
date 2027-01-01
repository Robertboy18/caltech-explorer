import { test, expect } from 'vitest'
import { walk, grid } from './terrainFixture'
import { ground } from '../rooms/playfield'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { fillLots } from '../src/world/grounds/parking'
import { inside } from '../src/engine/polygons'
import { tennisCrossing, crossingFinish } from '../src/world/athletics/tennisCrossing'
import data from '../public/data/campus.json'

const lines = alignPaths(data.paths)
const turn = [-34.77, 371.26]
const approaches = [
  [[-34.74, 348], turn, [-35.07, 372.68], [-35.01, 376.04], [-34.96, 379.3], [-34.99, 387]],
  [[-34.74, 348], ...lines[523][0].toReversed().slice(0, 4), [-5.4, 382]],
]
test.each([0, 1])(
  'a continuous grade down the tennis walk and across the southern turn %s',
  (index) => {
    const points = approaches[index]
    let worst = 0,
      drift = 0
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [a, b] = points[i]
      const span = Math.hypot(a - x, b - z),
        n = Math.ceil(span / 0.05)
      let prior = walk(x, z)
      for (let k = 1; k <= n; k++) {
        const u = x + ((a - x) * k) / n,
          v = z + ((b - z) * k) / n,
          h = walk(u, v)
        drift = Math.max(drift, Math.abs(h - ground(u, v)))
        worst = Math.max(worst, (Math.abs(h - prior) * n) / span)
        prior = h
      }
    }
    expect(worst).toBeLessThan(0.08)
    expect(drift).toBeLessThan(0.19)
  },
)
test('the southwest toe falls away from the undisturbed court and carries the same tilt across the walkway', () => {
  for (const x of [-36.1, -34.96, -33.82]) {
    expect(walk(x, 365.5)).toBeCloseTo(-3.45, 1)
    expect(walk(x, 371.1)).toBeCloseTo(-3.82, 1)
  }
  expect(walk(-5.26, 367.22)).toBeCloseTo(-4.11, 1)
  for (const x of [-33.59, -30, -15, 0, 3.5])
    for (let z = 352; z <= 364.84; z += 0.25) {
      expect(grid.elevation(x, z)).toBeCloseTo(-2.93, 3)
    }
})

test('the drive connects the existing asphalt without paving over the islands', () => {
  const surfaces = []
  let ring
  fillLots(
    {
      beginPath() {
        ring = []
      },
      moveTo(x, z) {
        ring.push([x, z])
      },
      lineTo(x, z) {
        ring.push([x, z])
      },
      closePath() {},
      fill() {
        surfaces.push(ring)
      },
    },
    'black',
    data.surfaces,
  )
  const apron = surfaces.find((p) => inside(p, -35, 375.4))
  expect(apron).toBeTruthy()
  for (const [x, z] of [
    [-35.4, 372],
    [-36, 379],
    [-33.22, 368],
  ])
    expect(inside(apron, x, z)).toBe(false)
  for (const [x, z] of [
    [-36, 375],
    [-34.2, 376],
    [-29, 378],
    [-39.3, 376],
  ])
    expect(inside(apron, x, z)).toBe(true)
})

test('paint stays above the actual terrain and below two centimetres across every stripe', () => {
  let low = 1,
    high = -1
  tennisCrossing(
    {
      quad(...pts) {
        if (pts.pop() === crossingFinish.metal) return
        for (const [a, b, c] of [
          [0, 1, 2],
          [0, 2, 3],
          [0, 1, 3],
          [1, 2, 3],
        ]) {
          for (let i = 0; i <= 10; i++)
            for (let j = 0; j <= 10 - i; j++) {
              const [x, y, z] = pts[a].map(
                (p, k) => p + ((pts[b][k] - p) * i) / 10 + ((pts[c][k] - p) * j) / 10,
              )
              const clearance = y - walk(x, z)
              low = Math.min(low, clearance)
              high = Math.max(high, clearance)
            }
        }
      },
    },
    walk,
  )
  expect(low).toBeGreaterThan(0.003)
  expect(high).toBeLessThan(0.02)
})
