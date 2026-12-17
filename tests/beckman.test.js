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
