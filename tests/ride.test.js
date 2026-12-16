import { test, expect } from 'vitest'
import * as T from 'three'
import { avatars } from '../src/avatar'
import { followOrbit } from '../src/bike'
import { heartCourt, courtPost } from '../src/heartCourt'

test('manual orbit returns behind the bike at the same rate across frame rates', () => {
  for (const fps of [15, 30, 60, 120]) {
    let a = 2 * Math.PI - 0.8
    for (let i = 0; i < fps; i++) a = followOrbit(a, 1 / fps)
    expect(a).toBeCloseTo(-0.8 * Math.exp(-6), 6)
  }
})
test('rider follows heading and clears a wall without snapping back', () => {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera()
  const draw = avatars(cam, scene)
  const p = { x: 0, z: 0, yaw: 0, orbit: 0, pitch: 0, frameTime: 1 / 60 }
  const render = (blocked) => draw(2, 0, 0, 1, p, () => 0, 0.2, blocked, false)
  const old = globalThis.innerHeight
  try {
    globalThis.innerHeight = 720
    render(() => false)
    expect(cam.position.z).toBeCloseTo(4.38)
    p.yaw = Math.PI / 2
    render((x) => x < -2)
    expect(cam.position.z).toBeCloseTo(0)
    const r = p.arm
    expect(r).toBeLessThan(2)
    render(() => false)
    expect(p.arm).toBeGreaterThan(r)
    expect(p.arm).toBeLessThan(2.5)
    let calls = 0,
      parts = 0
    scene.traverseVisible((o) => {
      if (o.isMesh) {
        calls++
        parts += o.isInstancedMesh ? o.count : 1
      }
    })
    expect(calls).toBeLessThan(40)
    expect(parts).toBeGreaterThan(90)
  } finally {
    globalThis.innerHeight = old
  }
})
test('the shaded court keeps the middle open and its edging rideable', () => {
  const treads = []
  heartCourt(
    {
      cyl() {},
      box() {},
      quad() {},
      tread(...args) {
        treads.push(args)
      },
    },
    () => 0,
  )
  expect(treads).toHaveLength(48)
  expect(courtPost(-161.8,-19.15,0,.22)).toBe(true)
  expect(courtPost(-159, -17, 0, 0.52)).toBe(false)
  expect(courtPost(-150.1, -20.9, 0, 0.52)).toBe(true)
})
