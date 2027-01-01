import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { Raycaster, Vector3 } from 'three'
import { campusRoom } from '../src/interiors/campusRooms'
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
  for (const y of [2.645, 2.71, 5.18, 6.16, 6.733, 6.831]) {
    const hits = ray(.4, y, -1.49, -1, 0, 0, .5)
    expect(hits.length, String(y)).toBeGreaterThan(0)
  }
  expect(room.blocked(0, -1.49)).toBe(false)
})

test('the work light has two supports all the way to the ceiling and attached cabinet pulls', () => {
  for (const x of [1.75 - .886, 1.75 + .886])
    for (const y of [2.31, 3.95, 5.2, 6.733, 6.824])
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

test('the gallery has a luminous ring over the low lobby and an open ceiling above the lab', () => {
  const up = (x, z) => ray(x, 1.7, z, 0, 1, 0, 6)[0]
  const panel = up(.06, 2.82)
  expect(panel.object.material.name).toBe('diffuser')
  expect(panel.point.y).toBeGreaterThan(3)
  expect(panel.point.y).toBeLessThan(3.5)
  expect(up(.06, 4.86).point.y).toBeGreaterThan(panel.point.y + .2)
  expect(up(2.75, -2.05).point.y).toBeGreaterThan(5.9)
  const { x, z } = room.spawn
  const delta = new Vector3(-x, 3.91 - 1.66, -1.49 - z).normalize()
  const first = ray(x, 1.66, z, ...delta.toArray(), 8)[0]
  expect(first.object.material.name).toBe('membrane')
})

test('the catwalk has closely spaced metal bars enclosing the viewing edge on three sides', () => {
  const sides = [-1,1]
  for (const s of sides) {
    const hits = new Set()
    for (let i = 0; i < 200; i++) {
      for (const hit of ray(s * 3.58, 4.31, -2 + i * .01, s, 0, 0, .53))
        if (hit.object.material.name === 'metal') hits.add(hit.instanceId)
    }
    expect(hits.size).toBeGreaterThan(10)
  }
  expect(ray(0, 4.8, -5.14, 0, 0, -1, 1).some(hit => hit.object.material.name === 'metal')).toBe(true)
})

test('the framed lab viewing window has a sill, glazing and a clear approach with a bench behind it', () => {
  // The pane at 5.77 and back wall at 6.975 must both be in range.
  const look = y => ray(4.8, y, -.96, 1, 0, 0, 2.6)
  expect(look(.929)[0].object.material.name).toBe('metal')
  expect(look(1.5)[0].object.material.name).toBe('glass')
  expect(look(1.5).at(-1).point.x).toBeGreaterThan(6)
  expect(look(1.5).at(-1).point.x).toBeLessThan(7.1)
  expect(look(1.5).at(-1).object.material.name).toBe('wood')
  expect(room.blocked(5.2, -1)).toBe(false)
  expect(room.blocked(5.82, -1)).toBe(true)
})

test('the casework has a continuous toe kick and the graphic belongs to the lobby', () => {
  for (let x = .1; x < 3.31; x += .32)
    expect(ray(x, .012, -6, 0, 0, -1, 1.04).length).toBeGreaterThan(0)
  const art = ray(-4.9, 1.97, 4.92, -1, 0, 0)[0].object
  expect(art.material.map).toBeTruthy()
  expect(art.position.z - art.geometry.parameters.width / 2).toBeGreaterThan(1.6)
  expect(art.position.z + art.geometry.parameters.width / 2).toBeLessThanOrEqual(7.6)
})

test('the viewing bay head and sill meet the jambs without a coplanar second face', () => {
  for (const z of [-4.18, .6]) for (const y of [.966, 2.302]) {
    const hits = ray(5.936, y, z, 1, 0, 0, .12)
    expect(hits, String([y, z])).toHaveLength(1)
  }
})

test('the lamp wraps the concrete piers and the upper cabinet has one top face', () => {
  for (const s of [-1, 1]) {
    const hits = ray(4.28 * s, 2.77, 5.72, 0, 1, 0, .68)
    expect(hits.filter(h => h.object.material.name === 'diffuser')).toHaveLength(0)
    expect(ray(3.92 * s, 2.77, 5.72, 0, 1, 0, .68)[0].object.material.name).toBe('diffuser')
  }
  const top = ray(.22, 2.73, -7.497, 0, -1, 0, .445)
  expect(top.map(hit => hit.object.material.name)).toEqual(['wood'])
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
