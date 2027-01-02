import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { plantMooreLane, laneSurface, laneCanopy } from '../src/world/moore/mooreLane'

test('the trees in the long planter lean over the lane without crowding the doors', () => {
  const trees = [],
    shadows = []
  for (let i = 0; i < 2; i++) plantMooreLane(trees, (...a) => shadows.push(a))
  expect(trees.length).toBe(6)
  expect(shadows.length).toBe(6)
  for (const [x, z, k, h, , pitch, , spread] of trees) {
    expect(z).toBeLessThan(-210.5)
    expect(z).toBeGreaterThan(-212)
    expect(k).toBe(3)
    expect(h).toBeGreaterThan(20)
    expect(h).toBeLessThan(24)
    for (const center of [39.27, 72.55]) expect(Math.abs(x - center)).toBeGreaterThan(3.25)
    expect(pitch * h).toBeGreaterThan(1.5)
    expect(h * spread).toBeLessThan(10)
  }
})

test('asphalt follows the survey drive and stops short of the two side walks', () => {
  const marks = [],
    ctx = {
      save() {},
      restore() {},
      clip() {},
      rect(...r) {
        this.rectArgs = r
      },
      moveTo() {},
      lineTo(...p) {
        marks.push(p)
      },
      beginPath() {},
      closePath() {},
      fill() {
        this.paint = this.fillStyle
      },
    }
  laneSurface(ctx, false, data)
  const ring = data.surfaces.find(([kind, p]) => kind === 'Driveway' && p[0][0] === 123.78)[1]
  expect(marks).toEqual(ring)
  expect(ctx.paint).toBe('#747477')
  expect(ctx.rectArgs[1]).toBeGreaterThan(-211)
  expect(ctx.rectArgs[2]).toBeGreaterThan(60)
  expect(ctx.rectArgs[1] + ctx.rectArgs[3]).toBeLessThan(-188)
  laneSurface(ctx, true, data)
  expect(ctx.paint).toBe('#a4998d')
})

test('the lifted crown leaves the lane and its trunk transformation independent', () => {
  const trees = []
  plantMooreLane(trees, () => {})
  const [x, z, , h] = trees[2]
  const m = laneCanopy(x, z)
  expect(m).toBeDefined()
  const relative = (y) => m.offset * h + m.height * y * h
  expect(relative(0.37)).toBeGreaterThan(11.4)
  expect(relative(1.03)).toBeGreaterThan(20)
  expect(relative(1.12)).toBeLessThan(23)
  expect(laneCanopy(62, -210)).toBeUndefined()
})
