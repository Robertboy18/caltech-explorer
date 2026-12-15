import { expect, test } from 'vitest'
import { Scene } from 'three'
import { auditoriumApron, inFountain, deck } from '../src/beckman'

test('each Beckman basin excludes trees and contains a static plume', () => {
  const scene = new Scene()
  auditoriumApron(scene, { cyl(){}, box(){}, quad(){} }, () => deck)
  expect(scene.children).toHaveLength(4)
  for (const plume of scene.children) {
    const {x,z} = plume.position
    expect(inFountain(x + 3,z)).toBe(true)
    expect(inFountain(x + 5,z)).toBe(false)
    plume.geometry.computeBoundingBox()
    const {min,max} = plume.geometry.boundingBox
    expect(min.y).toBeGreaterThanOrEqual(0)
    expect(max.y).toBeGreaterThan(3)
    expect(Math.max(max.x,max.z,-min.x,-min.z) * plume.scale.x).toBeLessThan(2.94)
  }
})
