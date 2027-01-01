import { expect, test, vi } from 'vitest'
import * as T from 'three'
import { Batch } from '../src/engine/build'
import { finishTable } from '../src/materials/finishTable'
import { district, ranges } from '../src/engine/distance'
import { faceRuns } from '../src/engine/faceRuns'

function street(options = {}) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(70, 1.8, 0.2, 2000)
  const b = new Batch()
  const wall = () => b.quad([-4, -3, -10], [4, -3, -10], [4, 3, -10], [-4, 3, -10], '#998877')
  if (options.trim) b.fine(wall)
  else if (options.box) b.box(0, 0, -10, 8, 6, 0.35, '#998877')
  else wall()
  const block = b.mesh(finishTable())
  block.material = new T.MeshLambertMaterial({ side: T.DoubleSide, transparent: !!options.glass })
  if (options.room) block.name = '043 exterior'
  const object = (x, y, z) => district(new T.Mesh(new T.BoxGeometry(1, 1, 1).translate(x, y, z)))
  const behind = object(0, 0, -30),
    front = object(0, 0, -7)
  const above = object(0, 9, -30),
    edge = object(12, 0, -30)
  scene.add(cam, district(block, block.material), front, behind, above, edge)
  scene.userData.outdoors = true
  const walkers = vi.fn()
  const update = ranges(scene, walkers)
  const draw = (shadow = false) => update(cam.position, false, cam, shadow)
  return { cam, block, behind, front, above, edge, draw, walkers }
}

test.each([false, true])('occlude only boxes fully behind opaque walls (box %s)', (box) => {
  const { cam, behind, front, above, edge, draw } = street({ box })
  draw()
  expect(behind.visible).toBe(false)
  expect([front, above, edge].every((m) => m.visible)).toBe(true)
  draw(true)
  expect(behind.visible).toBe(true)
  draw()
  expect(behind.visible).toBe(false)
  cam.near = 11
  cam.updateProjectionMatrix()
  draw()
  expect(behind.visible).toBe(true)
  cam.near = 0.2
  cam.updateProjectionMatrix()
  cam.position.x = 10
  draw()
  expect(behind.visible).toBe(true)
})

test.each(['trim', 'room', 'glass'])('never hide scenery behind %s', (key) => {
  const { behind, draw } = street({ [key]: true })
  draw()
  expect(behind.visible).toBe(true)
})

test('stationary views still update people and invalidate on turns and shadows', () => {
  const { cam, block, walkers, draw } = street()
  const clip = vi.spyOn(block.userData, 'clip')
  draw()
  draw()
  expect(walkers).toHaveBeenCalledTimes(2)
  expect(clip).toHaveBeenCalledTimes(1)
  draw(true)
  expect(clip).toHaveBeenCalledTimes(2)
  cam.rotation.y = Math.PI
  draw()
  expect(block.visible).toBe(false)
  cam.rotation.y = 0
  draw()
  expect(block.visible).toBe(true)
})

test('partial draws respect both detail ranges and restore all faces for shadows', () => {
  const g = new T.BufferGeometry()
  const positions = [],
    indices = []
  for (let x = 0; x < 8; x++) {
    positions.push(x, 0, 0, x, 1, 0, x, 0, 1)
    for (let i = 0; i < 256; i++) indices.push(3 * x, 3 * x + 1, 3 * x + 2)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('finish', new T.Uint16BufferAttribute(new Uint16Array(24), 1))
  g.setIndex(indices)
  const draw = faceRuns(g)
  const view = { intersectsBox: (b) => b.min.x === 2 || b.min.x === 5 }
  expect(draw(view, 0, Infinity)).toBe(true)
  expect(g.drawRange).toEqual({ start: 1536, count: 3072 })
  expect(draw(view, 1542, 3000)).toBe(true)
  expect(g.drawRange).toEqual({ start: 1542, count: 3000 })
  expect(draw(view, 0, 768)).toBe(false)
  draw(null, 6, 6000)
  expect(g.drawRange).toEqual({ start: 6, count: 6000 })
  expect([...g.index.array]).toEqual(indices)
})

test('a pool can show an object hidden by a wall, then leave the cached view', () => {
  const { cam, behind } = street()
  const scene = cam.parent
  const pool = new T.Mesh(new T.PlaneGeometry(3, 3))
  pool.isReflector = true
  pool.position.set(0, -1, -6)
  let active = false
  pool.userData.inView = () => active
  const reflection = { intersectsBox: () => true }
  pool.userData.reflectedFrustum = () => reflection
  scene.add(pool)
  const cull = ranges(scene)
  for (active of [false, true, true, false]) {
    cull(cam.position, false, cam)
    expect(behind.visible).toBe(active)
  }
})
