import { test, expect } from 'vitest'
import * as T from 'three'
import { traditions } from '../src/gameplay/traditions'
import { eastScreen, hall, pierSpan } from '../src/world/hall/hallPlan'
import { walkStart } from '../src/map/routes'

test('both Lloyd displays stay in front of the actual stone screen', () => {
  const scene = new T.Scene()
  const base = 2.4
  const event = traditions(scene, (x, z) =>
    x === hall.terrace[0] && z === hall.terrace[1] ? base : 0,
  )
  const day = Date.parse('2026-12-17T11:00:00-08:00')
  const night = event.select(53, day)
  expect(night).not.toBe(day)
  const [x, z] = walkStart(53)
  const maxElevation = Math.atan2(base + hall.peak - 1.77, Math.hypot(x - eastScreen(0), z - 92))
  expect(maxElevation).toBeLessThan(0.29 + (29 * Math.PI) / 180)
  function clearBulbs() {
    const lights = []
    scene.traverseVisible((o) => {
      if (!o.isPoints) return
      const p = o.geometry.getAttribute('position')
      for (let j = 0; j < p.count; j++) lights.push([p.getX(j), p.getY(j), p.getZ(j)])
    })
    expect(lights.length).toBeGreaterThan(400)
    let clearance = Infinity
    for (const [x, y, z] of lights) {
      const u = Math.min(pierSpan / 2, Math.abs(z - 92))
      clearance = Math.min(clearance, x - eastScreen(u), y - base - 4.7, hall.peak + base - y)
    }
    expect(clearance).toBeGreaterThan(0.12)
    return lights.length
  }
  const tree = clearBulbs()
  expect(event.play()).toBe('See light tree')
  expect(event.active).toBe(true)
  expect(clearBulbs()).not.toEqual(tree)
  const count = scene.children.length
  expect(event.play()).toBe('See Lloyd lettering')
  expect(clearBulbs()).toBe(tree)
  event.play()
  expect(scene.children.length).toBe(count)
  expect(event.select(null, night)).toBe(day)
  expect(event.active).toBe(false)
  expect(scene.children.some((c) => c.visible)).toBe(false)
})

test('the drop starts from the terrace datum and clears the landing after leaving', () => {
  const scene = new T.Scene()
  const event = traditions(scene, (x, z) =>
    x === hall.terrace[0] && z === hall.terrace[1] ? 2 : 0,
  )
  const t = performance.now()
  event.select(54, Date.now())
  event.tick(t)
  const fruit = scene.children.find((c) => c.visible).children[0]
  expect(fruit.position.y).toBeCloseTo(hall.parapet + 2)
  event.tick(t + 3200)
  expect(fruit.visible).toBe(false)
  event.play()
  expect(fruit.visible).toBe(true)
  event.select(null, Date.now())
  expect(event.tick(t + 5000)).toBe(false)
  expect(event.active).toBe(false)
})
