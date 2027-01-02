import * as T from 'three'
import { test, expect } from 'vitest'
import { jets, fountainClock, flowTime } from '../src/world/grounds/flow'
import { windowGlow } from '../src/engine/lighting'
import { greeting } from '../src/gameplay/students'

test('night windows vary between rooms and stay stable between frames', () => {
  const row = () =>
    Array.from({ length: 30 }, (_, i) => windowGlow(i * 2, 5, 9, 1, 2))
  const sample = row()
  expect(row()).toEqual(sample)
  expect(sample).toContain(0)
  expect(sample.some((v) => v > 0)).toBe(true)
})
test('fountains advance without buffer uploads and stop requesting frames out of view', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const basin = jets(scene, 0, 0, -10)
  basin.stream(0, 0, 0, 2, 0, 0, 2, 30)
  basin.build(4)
  const tick = fountainClock(scene)
  expect(tick(1000, camera, false)).toBe(true)
  camera.rotation.y = Math.PI
  camera.updateMatrixWorld()
  expect(tick(2000, camera, false)).toBe(false)
  expect(flowTime.value).toBe(2)
  for (const a of Object.values(scene.children[0].geometry.attributes))
    expect(a.version).toBe(0)
})
test('repeat visits rotate through six greetings', () => {
  for (let id = 0; id < 32; id++)
    expect(
      new Set(Array.from({ length: 6 }, (_, i) => greeting(id, i))).size,
    ).toBe(6)
})
