import { describe, expect, test } from 'vitest'
import { encodeArea, surveyTriangles } from '../scripts/hide-grid.mjs'
import { sightOf } from '../src/rules/hideSight.js'
import { sightRange } from '../src/rules/hide.js'

const frame = { x0: -20, z0: -20, n: 80, y0: -0.2 }

// The twelve triangles of a box standing from `low` to `high`, turned by yaw.
function box(x, z, w, d, low, high, yaw = 0) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const p = [-1, 1].flatMap((i) =>
    [low, high].flatMap((y) =>
      [-1, 1].map((k) => [x + (i * w * c) / 2 + (k * d * s) / 2, y, z - (i * w * s) / 2 + (k * d * c) / 2]),
    ),
  )
  const faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
  return faces.flatMap(([a, b, e, f]) => [[...p[a], ...p[b], ...p[e]], [...p[a], ...p[e], ...p[f]]])
}

const survey = (...solids) => {
  const data = { areas: { test: encodeArea(surveyTriangles(solids.flat(), frame), frame) } }
  return sightOf(JSON.parse(JSON.stringify(data)))
}
const standing = (x, z) => ({ x, y: 0, z, yaw: 0 })
// Yaw 0 looks toward -z, so the tail points toward +z.
const crouched = (x, z, yaw = 0) => ({ x, y: 0, z, yaw, crouch: true })

describe('sight', () => {
  test('open ground hides nobody', () => {
    const sees = survey()
    expect(sees('test', standing(0, 12), crouched(0, 0))).toBe(true)
    expect(sees('test', standing(-9, -7), standing(8, 9))).toBe(true)
  })

  test('a wall blocks', () => {
    const sees = survey(box(0, 3, 8, 0.3, 0, 3))
    expect(sees('test', standing(0, 12), crouched(0, 0))).toBe(false)
    expect(sees('test', standing(0, 12), standing(0, 0))).toBe(false)
    // Round the end of it.
    expect(sees('test', standing(14, 4), crouched(0, 0))).toBe(true)
  })

  test('something a step from the seeker does not hide what shows past its edge', () => {
    // The box stops at x 0.41, a little short of the line of sight, but the
    // survey holds it as filling its half-metre cell.
    const sees = survey(box(-0.095, 16.75, 1.01, 0.2, 0, 3))
    expect(sees('test', standing(0.46, 18), crouched(0.46, -12))).toBe(true)
  })

  test('a corner of a slanted wall does not fill the whole cell', () => {
    // The whole hider shows past the end of this wall, but cells that hold both
    // of its directions were once treated as solid blocks.
    const sees = survey(box(0, 0, 6, 0.3, 0, 3, 0.75))
    expect(sees('test', standing(3.86, -3.48), crouched(-4, 4.95, 4.31))).toBe(true)
  })

  test('a wall blocks at any angle, from either side', () => {
    for (const yaw of [0.3, Math.PI / 4, 1.1, Math.PI / 2, 2.2, 2.75]) {
      const sees = survey(box(0, 0, 14, 0.3, 0, 3, yaw))
      // Two points either side of the wall, along its normal.
      for (let along = -2; along <= 2; along += 0.23) {
        const u = [Math.cos(yaw), -Math.sin(yaw)],
          v = [Math.sin(yaw), Math.cos(yaw)]
        const at = (a, b) => [u[0] * a + v[0] * b, u[1] * a + v[1] * b]
        const near = at(along, 4),
          far = at(along + 0.11, -3)
        expect(sees('test', standing(...near), crouched(...far, yaw)), `yaw ${yaw} at ${along}`).toBe(false)
        expect(sees('test', standing(...far), crouched(...near, yaw)), `yaw ${yaw} at ${along}`).toBe(false)
      }
    }
  })

  test('a thin screen off square has no chinks', () => {
    // Turned a little off the grid, a wall is surveyed as a flight of steps.
    for (const yaw of [0.2, 0.38, -0.3, Math.PI / 2 + 0.38]) {
      const sees = survey(box(0, 0, 16, 0.06, 0, 3, yaw))
      const u = [Math.cos(yaw), -Math.sin(yaw)],
        v = [Math.sin(yaw), Math.cos(yaw)]
      const at = (a, b) => [u[0] * a + v[0] * b, u[1] * a + v[1] * b]
      for (let along = -3; along <= 3; along += 0.07)
        for (const slant of [-2.4, -1.2, 0, 1.2, 2.4]) {
          const near = at(along + slant * 3, 3),
            far = at(along - slant * 1.5, -1.5)
          expect(sees('test', standing(...near), crouched(...far, yaw)), `yaw ${yaw} at ${along} slant ${slant}`).toBe(false)
        }
    }
  })

  test('somebody standing just in front of a wall is seen along it', () => {
    const sees = survey(box(0, 0, 20, 0.4, 0, 3))
    for (const gap of [0.22, 0.4, 0.82]) {
      const z = 0.2 + gap
      expect(sees('test', standing(-9, z), crouched(6, z, Math.PI / 2))).toBe(true)
      expect(sees('test', standing(-9, z + 0.6), standing(6, z))).toBe(true)
    }
  })

  test('an arch does not block', () => {
    // Two piers and a lintel above a 2.4 m opening.
    const sees = survey(box(-3.5, 3, 5, 0.4, 0, 4), box(3.5, 3, 5, 0.4, 0, 4), box(0, 3, 2, 0.4, 2.4, 4))
    expect(sees('test', standing(0, 12), crouched(0, 0))).toBe(true)
    expect(sees('test', standing(0, 12), standing(0, 0))).toBe(true)
    expect(sees('test', standing(4, 12), crouched(4, 0))).toBe(false)
  })

  test('an overhang does not block', () => {
    const sees = survey(box(0, 0, 6, 6, 2.6, 3.4))
    expect(sees('test', standing(0, 14), crouched(0, 0))).toBe(true)
    expect(sees('test', standing(12, 0), standing(0, 0))).toBe(true)
  })

  test('crouching behind a 1.5 m hedge hides', () => {
    const sees = survey(box(0, 2, 4, 1, 0, 1.5))
    for (const [x, z] of [[0, 14], [-3, 12], [3, 20]])
      expect(sees('test', standing(x, z), crouched(0, 0.6))).toBe(false)
  })

  test('standing tall behind a low hedge does not', () => {
    const sees = survey(box(0, 2, 4, 1, 0, 1.2))
    expect(sees('test', standing(0, 14), standing(0, 0.6))).toBe(true)
  })

  test('posts, rails and picket fences hide nobody', () => {
    const pickets = []
    for (let x = -3; x <= 3; x += 0.13) pickets.push(...box(x, 2, 0.025, 0.025, 0, 1.6))
    const rails = [0.3, 0.9, 1.5].flatMap((y) => box(0, 1.6, 6, 0.05, y, y + 0.05))
    const posts = [-1, 0, 1].flatMap((x) => box(x, 3, 0.14, 0.14, 0, 3))
    const sees = survey(pickets, rails, posts)
    expect(sees('test', standing(0, 12), crouched(0, 0))).toBe(true)
  })

  test('a higher seeker looks over a hedge', () => {
    const sees = survey(box(0, 1.8, 6, 1, 0, 1.5))
    const balcony = { x: 0, y: 3.5, z: 9, yaw: 0 }
    expect(sees('test', balcony, crouched(0, 0))).toBe(true)
  })

  test('nobody is sent from beyond the range, and an unsurveyed area hides nobody', () => {
    const sees = survey(box(0, 3, 8, 0.3, 0, 3))
    expect(sees('test', standing(sightRange + 1, 0), crouched(0, 0))).toBe(false)
    expect(sees('elsewhere', standing(0, 12), crouched(0, 0))).toBe(true)
  })

  test('a full room of pairs is cheap to check', () => {
    const solids = []
    for (let i = -15; i <= 15; i += 6) for (let j = -15; j <= 15; j += 6) solids.push(...box(i, j, 2, 1, 0, 1.6))
    const sees = survey(solids)
    sees('test', standing(0, 0), crouched(1, 1))
    const start = performance.now()
    for (let n = 0; n < 6400; n++)
      sees('test', standing((n % 37) - 18, (n % 23) - 11), crouched((n % 29) - 14, (n % 31) - 15, n))
    // 100 server ticks of 8 by 8 pairs.
    expect(performance.now() - start).toBeLessThan(2000)
  })
})

describe('cover right beside the seeker', () => {
  // The survey exempts anything within arm's reach of the eye, so the exact
  // shape of a piece has to decide whether a hedge can be seen through.
  const beside = (boxes) =>
    sightOf({ areas: { test: { ...encodeArea(surveyTriangles([], frame), frame), boxes } } })
  // A screen along x at z = 0: [x, z, cos, sin, half along, half across, low, high]
  const screen = [0, 0, 1, 0, 1.5, 0.05, 0, 1.7]

  test('is not seen through, even at arm’s length', () => {
    const sees = beside([screen])
    expect(sees('test', standing(0, 0.35), crouched(0, -1, Math.PI))).toBe(false)
    expect(sees('test', standing(0, 0.3), crouched(0, -0.6, Math.PI))).toBe(false)
  })

  test('is still seen past and over', () => {
    const sees = beside([screen])
    expect(sees('test', standing(3, 0.3), crouched(0, -1, Math.PI))).toBe(true)
    expect(sees('test', standing(0, 8), standing(0, -1))).toBe(true)
  })
})
