import { test, expect, vi } from 'vitest'
import { move } from '../src/gameplay/geo'
import { ramoDoors } from '../src/world/baxter/ramoPlan'
import { housePlan } from '../src/world/baxter/ramoHouse'
import { interior } from '../src/interiors/interiors'
import { Raycaster, Vector3 } from 'three'

test('Ramo keeps the asymmetric seat numbering in the illustrated plan', () => {
  const { chairs } = housePlan()
  expect(new Set(chairs.map((c) => c.id)).size).toBe(371)
  const seat = (id) => chairs.find((c) => c.id === id)
  expect(seat('P16').x).toBeGreaterThan(8)
  expect(seat('P15')).toBeUndefined()
  expect(seat('U2')).toBeUndefined()
  expect(seat('D101').x).toBeGreaterThan(3)
  expect(seat('D114').x).toBeLessThan(-3)
  expect(seat('D101').z).toBeLessThan(seat('D107').z - 0.18)
  expect(seat('U108').z - seat('D108').z).toBeCloseTo(11.82, 1)
  expect(seat('U108').y - seat('D108').y).toBeCloseTo(2.86, 1)
})
test('both Ramo aisles run continuously from the exits to the stage', () => {
  const plan = housePlan()
  for (const side of [-1, 1]) {
    const p = side === 1 ? { ...plan.eastSpawn } : { ...plan.spawn }
    const walk = (dx, dz) => move(p, dx, dz, plan.blocked, true, plan.maxStride)
    expect(plan.blocked(p.x, p.z)).toBe(false)
    expect(plan.exitTo(p)).toBeUndefined()
    expect(plan.eyeHeight(p.x, p.z)).toBeCloseTo(4.516, 2)
    let y = 4.516
    while (p.z > -2.81) {
      const was = p.z
      walk(0, -0.04)
      expect(p.z).toBeLessThan(was)
      const next = plan.eyeHeight(p.x, p.z)
      expect(next).toBeLessThanOrEqual(y)
      expect(y - next).toBeLessThan(0.07)
      y = next
    }
    expect(y).toBeCloseTo(1.66)
    walk(-2 * p.x, 0)
    expect(p.x * side).toBeLessThan(-4)
    walk(0, -2)
    expect(p.z).toBeGreaterThan(-3.54)
    walk(0, 20)
    const landing = plan.exitTo(p)
    expect(landing).toMatchObject({ x: ramoDoors[side < 0 ? 1 : 0].x })
    expect(Math.cos(landing.yaw)).toBeLessThan(-0.84)
    expect(plan.blocked(p.x, 14)).toBe(true)
    expect(plan.blocked(0, 11.6)).toBe(true)
  }
})
test('every aisle reaches each numbered place along its curved row', () => {
  const plan = housePlan()
  for (const c of plan.chairs) {
    const p = { x: Math.sign(c.x) * 4.05, z: c.z - 0.417 }
    const row = c.z - plan.sag(c.x) - 0.417
    p.z = row + plan.sag(p.x)
    const n = Math.ceil(Math.abs(p.x - c.x) / 0.06)
    for (let i = n; i > 0; i--) {
      const dx = (c.x - p.x) / i
      move(p, dx, row + plan.sag(p.x + dx) - p.z, plan.blocked, true, plan.maxStride)
    }
    if (Math.abs(p.x - c.x) > 0.001 || plan.blocked(p.x, p.z)) throw Error('Cannot reach ' + c.id)
    expect(plan.blocked(c.x, c.z), c.id).toBe(true)
    const option = plan.seating.action(p)
    expect(option?.[0], c.id).toBe('Sit · ' + c.id)
    option[1]()
    expect(plan.seating.seat.y).toBeCloseTo(c.y + 1.18)
    expect(plan.seating.seat.yaw * c.x).toBeLessThan(0)
    plan.seating.action(p)[1]()
    expect(plan.seating.seat).toBeUndefined()
  }
})

test('raked floor, seats and doors agree with the walkable Ramo section', () => {
  const grad = () => ({ addColorStop() {} })
  const ctx = new Proxy(
    { createLinearGradient: grad, createRadialGradient: grad },
    { get: (t, k) => t[k] || (() => {}) },
  )
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  const room = interior({ code: '077', visit: { name: 'Ramo Auditorium' } })
  try {
    expect(room.title).toContain('Ramo')
    room.scene.updateMatrixWorld()
    const floor = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    function surface(x, z) {
      floor.ray.origin.set(x, 5.7, z)
      return floor.intersectObjects(room.scene.children)[0]?.point.y
    }
    for (const x of [-4.05, 4.05]) {
      for (let i = 0; i < 15; i++) {
        const z = -1.87 + 0.844 * i + room.sag(x)
        expect(surface(x, z)).toBeCloseTo(0.204 * i, 2)
        expect(room.eyeHeight(x, z)).toBeCloseTo(0.204 * i + 1.66, 2)
      }
    }
    expect(surface(0, -4.1)).toBeCloseTo(0.102, 2)
    expect(surface(0.24, -1.66)).toBeGreaterThan(0.71)
    expect(room.blocked(0, -5)).toBe(true)
    room.dispose()
    expect(room.scene.children).toHaveLength(0)
  } finally {
    vi.unstubAllGlobals()
  }
})
