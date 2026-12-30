import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { Raycaster, Vector3 } from 'three'
import { campusRoom } from '../src/campusRooms'
import { stubRoomCanvas } from './roomCanvas'

let room
beforeAll(() => {
  stubRoomCanvas()
  room = campusRoom('045')
  room.scene.updateMatrixWorld(true)
})
afterAll(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

function ray(x, y, z, dx, dy, dz, length = 1) {
  return new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz), 0, length)
    .intersectObject(room.scene)
}

test('the pressure envelope is one closed outward-facing surface and cheaper than 40 spheres', () => {
  const skin = room.scene.getObjectByName('Balloon membrane')
  expect(skin?.count).toBe(1)
  expect(skin.material.opacity).toBeGreaterThan(.7)
  expect(skin.material.opacity).toBeLessThan(1)
  const g = skin.geometry, idx = g.index.array
  expect(idx.length / 3).toBeLessThan(40 * 120)
  const edges = new Map(), point = i => new Vector3().fromBufferAttribute(g.attributes.position, i)
  let minFacing = Infinity
  for (let i = 0; i < idx.length; i += 3) {
    const a = point(idx[i]), b = point(idx[i + 1]), c = point(idx[i + 2])
    minFacing = Math.min(minFacing, b.sub(a).cross(c.sub(a)).dot(a))
    for (let j = 0; j < 3; j++) {
      const u = idx[i + j], v = idx[i + (j + 1) % 3]
      const key = Math.min(u, v) * g.attributes.position.count + Math.max(u, v)
      const edge = edges.get(key) ?? { n: 0, balance: 0 }
      edge.balance += u < v ? 1 : -1
      edge.n++
      edges.set(key, edge)
    }
  }
  expect(minFacing).toBeGreaterThan(0)
  expect([...edges.values()].filter(e => e.n !== 2 || e.balance !== 0)).toEqual([])
})

test('the roof tether meets the ceiling and the payload meets the balloon', () => {
  for (const y of [2.645, 2.71, 5.18, 6.16, 6.831]) {
    const hits = ray(.4, y, -1.49, -1, 0, 0, .5)
    expect(hits.length, String(y)).toBeGreaterThan(0)
  }
  expect(room.blocked(0, -1.49)).toBe(false)
})

test('the work light has two supports all the way to the ceiling and attached cabinet pulls', () => {
  for (const x of [1.75 - .886, 1.75 + .886])
    for (const y of [2.31, 3.95, 5.2, 6.824])
      expect(ray(x, y, -4.5, 0, 0, -1, .16).length, String([x,y])).toBeGreaterThan(0)
  for (const [y, depth] of [[.803, .026], [1.591, .027]]) {
    const front = ray(.292, y, -6.6, 0, 0, -1)
    expect(front.length).toBeGreaterThanOrEqual(2)
    expect(front[0].object.material.name).toBe('metal')
    expect(front[1].object.material.name).toBe('wood')
    expect(front[1].distance - front[0].distance).toBeLessThanOrEqual(depth)
  }
})

test('the bronze at the lobby has a connected pedestal without closing the exit aisle', () => {
  for (const y of [1.24, 1.31, 1.36, 1.52, 1.72])
    expect(ray(2.93, y, 1.9, 0, 0, 1).length, String(y)).toBeGreaterThan(0)
  for (let z = -3.7; z < 7.2; z += .08)
    for (const x of [-.73, 0, .73]) expect(room.blocked(x, z)).toBe(false)
})

test('thin seam highlights follow each gore without a second transparent surface', () => {
  const skin = room.scene.getObjectByName('Balloon membrane')
  const weight = skin.geometry.getAttribute('seam')
  expect(weight?.count).toBe(skin.geometry.attributes.position.count)
  const points = skin.geometry.attributes.position
  let edges = 0
  for (let i = 0; i < weight.count; i++) {
    if (Math.abs(points.getY(i)) < .01 && weight.getX(i) === 1) edges++
  }
  expect(edges).toBe(36)
})

test('a new visit releases the membrane material and its geometry exactly once', () => {
  const another = campusRoom('045')
  try {
    const balloon = another.scene.getObjectByName('Balloon membrane')
    expect(balloon).toBeDefined()
    const geometry = vi.fn(), material = vi.fn()
    balloon.geometry.addEventListener('dispose', geometry)
    balloon.material.addEventListener('dispose', material)
    another.dispose()
    expect(geometry).toHaveBeenCalledOnce()
    expect(material).toHaveBeenCalledOnce()
  } finally {
    if (another.scene.children.length) another.dispose()
  }
})
