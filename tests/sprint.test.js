import { test, expect } from 'vitest'
import { sprintStart, sprintStep, sprintTap, sprintPoint, sprintBeat } from '../src/rules/sprint'
import { sprintFinish, straight, oval, radius, lane, lapStart } from '../src/world/athletics/athletics'

test('the 100 m dash runs in the middle of lane four up to the painted finish', () => {
  const start = sprintPoint(0),
    end = sprintPoint(100)
  expect(Math.hypot(end.x - start.x, end.z - start.z)).toBeCloseTo(100)
  for (let i = 0; i <= 100; i++) {
    const { x, z, yaw } = sprintPoint(i)
    expect(x - start.x).toBeCloseTo(Math.sin(yaw) * i)
    expect(z - start.z).toBeCloseTo(-Math.cos(yaw) * i)
    const u = x - oval[0],
      v = z - oval[1]
    expect(Math.cos(oval[2]) * u + Math.sin(oval[2]) * v).toBeCloseTo(sprintFinish - 100 + i)
    expect(Math.cos(oval[2]) * v - Math.sin(oval[2]) * u).toBeCloseTo(radius + 3.5 * lane)
  }
})

test('the start is deliberate and a held input cannot score twice', () => {
  const r = sprintStart()
  sprintStep(r, 2.65)
  expect(sprintTap(r)).toBe('early')
  expect(r.distance).toBe(0)
  sprintStep(r, 1.35)
  expect(r.distance).toBe(0)
  expect(sprintTap(r)).toBe('on')
  expect(sprintTap(r)).toBe('repeat')
  expect(r.hits).toBe(1)
  sprintStep(r, 0.21)
  expect(sprintTap(r)).toBe('repeat')
  sprintStep(r, 0.1)
  expect(sprintTap(r)).toBe('off')
  expect(r.hits).toBe(1)
  expect(sprintBeat(0.5)).toBeCloseTo(0.5)
  expect(sprintBeat(0.34)).toBeLessThan(0.26)
  expect(sprintBeat(1.16)).toBeGreaterThan(0.74)
})

function finish(hz, taps, lag = 0) {
  const r = sprintStart()
  sprintStep(r, 3)
  for (let i = 0; i < hz * 25 && !r.finish; i++) {
    if (i >= lag && (i === lag || (taps && (i - lag) % taps === 0))) sprintTap(r)
    sprintStep(r, 1 / hz)
  }
  return r
}

test('sprint timing is independent of refresh rate, with acceleration and coasting', () => {
  const first = finish(30, 15)
  expect(first.finish).toBeGreaterThan(10)
  expect(first.finish).toBeLessThan(13)
  for (const hz of [20, 30, 60, 90, 120, 144]) {
    const r = finish(hz, hz / 2)
    expect(r.finish).toBeCloseTo(first.finish, 5)
    expect(r.distance).toBe(100)
    expect(r.hits).toBe(first.hits)
    const frozen = { ...r }
    sprintTap(r)
    sprintStep(r, 1)
    expect(r).toEqual(frozen)
  }
  expect(finish(60, 30, 12).finish).toBeGreaterThan(first.finish + 1)
  expect(finish(60, 1).finish).toBeGreaterThan(first.finish + 1)
  expect(finish(60, 0).finish).toBeGreaterThan(first.finish + 5)
})

test('each 400 m start compensates for the track outside lane one', () => {
  for (let i = 0; i < 6; i++) {
    const { x, angle } = lapStart(i)
    const r = radius + i * lane + (i === 0 ? 0.3 : 0.2)
    const lap = straight * 2 + 2 * Math.PI * r
    expect(lap - (x - sprintFinish - r * angle)).toBeCloseTo(400)
    if (i <= 2) expect(x).toBeLessThan(straight / 2)
    else expect(angle).toBeLessThan(0)
  }
})

test('a long update across coasting and finish preserves the finishing speed', () => {
  const r = sprintStart()
  sprintStep(r, 3)
  sprintTap(r)
  sprintStep(r, 25)
  const fine = finish(120, 0)
  expect(r.finish).toBeCloseTo(fine.finish, 4)
  expect(r.speed).toBeCloseTo(fine.speed, 5)
})
