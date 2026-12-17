import { basinGeometry } from '../src/relief'
import { courtFountain } from '../src/beckmanCourt'
import { expect, test } from 'vitest'
import { Scene } from 'three'
import { auditoriumApron, inFountain, deck } from '../src/beckman'

test('each Beckman basin excludes trees and contains the animated spray', () => {
  const scene = new Scene()
  auditoriumApron(scene, { cyl(){}, box(){}, quad(){} }, () => deck)
  expect(scene.children).toHaveLength(4)
  for (const plume of scene.children) {
    const {x,z} = plume.position
    expect(inFountain(x + 3,z)).toBe(true)
    expect(inFountain(x + 5,z)).toBe(false)
    // Positions are nozzle coordinates. Sample the shader's ballistic arc.
    const {position, path, flight} = plume.geometry.attributes
    let peak = 0, radius = 0, bottom = Infinity
    for (let i = 0; i < position.count; i++) {
      for (const t of [0, .5, 1]) {
        const x = position.getX(i) + path.getX(i) * t
        const z = position.getZ(i) + path.getZ(i) * t
        const y = position.getY(i) + path.getY(i) * t + 4 * flight.getZ(i) * t * (1-t)
        peak = Math.max(peak, y)
        bottom = Math.min(bottom, y)
        radius = Math.max(radius, Math.hypot(x, z))
      }
    }
    expect(bottom).toBeGreaterThanOrEqual(0)
    expect(peak).toBeGreaterThan(3)
    expect(radius).toBeLessThan(2.94)
  }
})

test('four separate auditorium mirrors share one plane and stay inside their rims', () => {
  const scene = new Scene()
  const basins = auditoriumApron(scene, { cyl(){}, box(){}, quad(){} }, () => deck)
  const { geometry, origin } = basinGeometry(basins)
  expect(origin.y).toBeCloseTo(deck + .45)
  expect(geometry.index.count).toBe(4 * 24 * 3)
  const p = geometry.attributes.position
  basins.forEach(({ x, z }, i) => {
    for (let j = 0; j < 25; j++) {
      const k = i * 25 + j
      const r = Math.hypot(origin.x + p.getX(k) - x, origin.z - p.getY(k) - z)
      expect(r).toBeCloseTo(j ? 2.91 : 0)
    }
    for (const k of geometry.index.array.slice(i*72, (i+1)*72))
      expect(Math.floor(k/25)).toBe(i)
  })
})

test('the courtyard mirror follows the four lobes at the spray landing height', () => {
  const basin = courtFountain(new Scene(), { cyl(){}, quad(){} }, () => 3)
  const { geometry, origin } = basinGeometry([basin])
  expect(origin.y).toBeCloseTo(3.23)
  const p = geometry.attributes.position
  expect(p.getX(1)).toBeCloseTo(2.33)
  expect(Math.hypot(p.getX(13), p.getY(13))).toBeCloseTo(1.87)
})
