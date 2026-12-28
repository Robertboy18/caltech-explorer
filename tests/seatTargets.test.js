import { describe, expect, it } from 'vitest'
import { checkSeats, seatTargets } from '../scripts/rail-arrivals.mjs'

const seat = { x: 10, y: 0.5, z: 20, yaw: 0, w: 0.5, d: 0.4 }
const targets = (...seats) => [...seatTargets(seats)]
const flying = (list) => list.filter((t) => t[3] === 1)
const walking = (list) => list.filter((t) => t[3] === 0)
const values = (list, i) => [...new Set(list.map((t) => t[i]))].sort((a, b) => a - b)

describe('seat arrival targets', () => {
  it('samples the seat, its edges and a margin on every side', () => {
    const list = flying(targets(seat))
    expect(list).toHaveLength(5 * 5 * 4)
    expect(values(list, 0)).toEqual([9.59, 9.75, 10, 10.25, 10.41])
    expect(values(list, 1)).toEqual([19.64, 19.8, 20, 20.2, 20.36])
    expect(values(list, 2)).toEqual([0, 0.64, 1.57, 2.04])
  })

  it('turns the samples with the seat', () => {
    const list = flying(targets({ ...seat, yaw: Math.PI / 2 }))
    expect(values(list, 0)).toEqual([9.64, 9.8, 10, 10.2, 10.36])
    expect(values(list, 1)).toEqual([19.59, 19.75, 20, 20.25, 20.41])
  })

  it('spans a long bench from end to end without wide gaps', () => {
    const xs = values(flying(targets({ ...seat, w: 1.8 })), 0)
    expect(xs).toHaveLength(11)
    expect(xs[0]).toBe(8.94)
    expect(xs.at(-1)).toBe(11.06)
    expect(xs).toEqual(expect.arrayContaining([9.1, 10.9]))
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeLessThan(0.26)
  })

  it('aims the first landing of every walker at a sample', () => {
    const list = targets({ ...seat, yaw: 0.7 })
    const samples = flying(list)
    const walkers = walking(list)
    expect(walkers).toHaveLength(5 * 5 * 32)
    expect(values(walkers, 2)).toHaveLength(32)
    const misses = walkers.filter(([x, z, yaw]) => {
      const X = x - 1.6 * Math.sin(yaw),
        Z = z + 1.6 * Math.cos(yaw)
      return !samples.some((t) => Math.hypot(t[0] - X, t[1] - Z) < 0.025)
    })
    expect(misses).toEqual([])
  })

  it('is repeatable and drops targets that match to the centimetre', () => {
    const once = targets(seat)
    expect(targets(seat)).toEqual(once)
    expect(targets(seat, { ...seat })).toEqual(once)
    expect(targets(seat, { ...seat, x: 30 })).toHaveLength(once.length * 2)
    expect(targets()).toEqual([])
  })
})

it('refuses to pass a seat that no visitor can reach', () => {
  const ground = Object.assign(() => 0, {
    benches: [seat],
    chairs: [],
    contacts: { hits: () => false },
  })
  const qa = { obstruction: () => 'wall', buildingAt: () => null, wet: () => false, ground }
  expect(() => checkSeats(qa)).toThrow(/No approach reaches the seat at 10, 20/)
})

it('checks the sides of both elbows and Linde planter even though they are not sittable', async () => {
  const m = await import('../scripts/rail-arrivals.mjs')
  const items = m.gardenSurround()
  expect(items).toHaveLength(3)
  const list = flying(targets(...items))
  expect(list).toHaveLength(532)
  expect(values(list, 1)).toContain(143.58)
  expect(values(list, 0)).toEqual(expect.arrayContaining([-37.76, -27.29, -32.52]))
})
