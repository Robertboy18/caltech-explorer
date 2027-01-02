import { expect, test } from 'vitest'
import { Raycaster, Vector3 } from 'three'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { soil } from '../src/materials/detail'
import { district } from '../src/engine/distance'
import { finishTable } from '../src/materials/finishTable'
import { placeBuilding } from '../src/world/kit/foundations'
import { lindePatio } from '../src/world/linde/lindePatio'
import data from '../public/data/campus.json'
import { grid, treads, walk } from './terrainFixture'

const lab = structuredClone(data.buildings.find(b => b.code === '024'))
placeBuilding(lab, grid.elevation)
const stairs = treads.filter(([x, , z]) => x > -148 && x < -142 && z > 124 && z < 150)
const tables = [[-141.27, 137], [-139.04, 137], [-136.35, 133.42]]
const chairs = [
  ...tables.flatMap(([x, z]) => [[x-.73, z], [x+.73, z]]),
  [-139.04, 137.73], [-136.35, 132.69], [-136.35, 134.15],
]
const walls = [[-146.22, 142.7], [-142.96, 141], [-140.15, 138.35], [-134.63, 138.35]]
const drawn = base => {
  const b = new Batch({ contacts: createContacts() })
  lindePatio(b, base)
  return b
}
const b = drawn(lab.base)
const mesh = b.mesh(finishTable())
district(mesh, mesh.material)
const full = mesh.geometry
const hits = (x, z, r = .06) => b.contacts.hits(x, z, r, walk(x, z), walk(x, z) + 2.2)
const down = new Vector3(0, -1, 0)

test('Linde fired clay follows the two arms of the mapped terrace, stopping outside the beds and treads', () => {
  const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>',
    fragmentShader: '#include <map_fragment>\n#include <fog_fragment>' }
  soil(null, null, null, {}, {}).onBeforeCompile(shader)
  const rule = shader.fragmentShader.match(/bool linde=([^;]+);/)
  expect(rule).toBeTruthy()
  const tiled = new Function('x', 'z', `return ${rule[1]}`)
  for (const [x, z] of [...tables, [-145, 128.23], [-146.9, 140.6], [-144.4, 142.86], [-134.4, 127.62]])
    expect(tiled(x, z), `${x},${z}`).toBe(true)
  for (const [x, z] of [[-144, 127.92], [-141, 139], [-142.8, 141], [-144, 143.14], [-147.2, 141],
    [-134, 135], [-138, 127.33], [-135, 138.6]]) expect(tiled(x, z)).toBe(false)
  for (const [x, , z, w, , d, , yaw] of stairs)
    for (const u of [-w/2, w/2]) for (const v of [-d/2, d/2])
      expect(tiled(x + u*Math.cos(yaw) + v*Math.sin(yaw), z - u*Math.sin(yaw) + v*Math.cos(yaw))).toBe(false)
})

for (const [view, z] of [['close', 130], ['midrange', 70]]) {
  test(`timber groups, coping and sail support survive the ${view} index buffer`, () => {
    mesh.userData.range(new Vector3(-144, 3, z), true, false, 'low')
    expect(mesh.geometry === full).toBe(view === 'close')
    expect(mesh.geometry.index.count / 3).toBeLessThan(view === 'close' ? 1800 : 1000)
    function height(x, z) {
      const ground = walk(x, z)
      const ray = new Raycaster(new Vector3(x, ground + 1.7, z), down, 0, 1.7)
      return (ray.intersectObject(mesh)[0]?.point.y ?? -Infinity) - ground
    }
    for (const [x, z] of tables) expect(height(x, z)).toBeCloseTo(.76, 1)
    for (const [x, z] of chairs) {
      expect(height(x, z)).toBeCloseTo(.45, 1)
      const origin = new Vector3(x+.042, walk(x,z)+.52, z+.026)
      expect(new Raycaster(origin, down, 0, .11).intersectObject(mesh)).toHaveLength(1)
    }
    for (const [x, z] of walls) {
      expect(height(x, z)).toBeGreaterThan(.65)
      expect(height(x, z)).toBeLessThan(1.15)
    }
    const ray = new Raycaster(new Vector3(-138.8, lab.base + 4.45, 137), new Vector3(0, 0, 1), 0, 1.5)
    expect(ray.intersectObject(mesh).length).toBeGreaterThan(0)
    // Just outside the southern fabric edge and clear of the mast itself.
    const tie = new Raycaster(new Vector3(-138.62, lab.base + 5.8, 138.061), down, 0, .6)
    expect(tie.intersectObject(mesh).length).toBeGreaterThan(0)
  })
}

test('terrace walls, tables and chairs stop a rider and clear the view standing above them', () => {
  for (const [x, z] of [...walls, ...tables, ...chairs]) {
    expect(hits(x, z), `${x},${z}`).toBe(true)
    expect(b.contacts.hits(x, z, .02, walk(x, z) + 1.2, walk(x, z) + 1.8)).toBe(false)
  }
})

test('table pedestals and chair feet meet the local slope', () => {
  const batch = new Batch()
  const feet = new Set()
  batch.quad = (a, c, d, e, color) => {
    if (color !== '#503227' || d[1] - a[1] < .35) return
    for (const [x,y,z] of [a,c]) {
      feet.add(`${x},${z}`)
      const depth = grid.elevation(x, z) - y
      expect(depth).toBeGreaterThan(0)
      expect(depth).toBeLessThan(.08)
    }
  }
  lindePatio(batch, lab.base)
  expect(feet.size).toBe(4*(tables.length + chairs.length*4))
})

test('wall feet meet the graded paving and support the mast through its connection to the sail', () => {
  const boxes = []
  const batch = new Batch()
  batch.box = (x, y, z, w, h, d) => boxes.push({x, y, z, w, h, d})
  lindePatio(batch, lab.base)
  const spans = boxes.filter(({ x, z, w, d, h }) => x < -134 && z >= 138.3 && h > .8 && Math.max(w,d) > 1)
  expect(spans).toHaveLength(3)
  for (const { x, y, z, w, h, d } of spans)
    for (const u of [-w/2, w/2]) for (const v of [-d/2, d/2]) {
      const ground = grid.elevation(x + u, z + v)
      expect(y - h/2).toBeLessThan(ground)
      expect(y + h/2).toBeGreaterThan(ground + .5)
    }
  for (const y of [1.55, 2.35, 2.49, 4.2, 5.53])
    expect(b.contacts.hits(-138.8, 138.2, .02, lab.base+y, lab.base+y+.02)).toBe(true)
})

test('both flights, the portal and the walking line around Perception stay open', () => {
  expect(stairs).toHaveLength(6)
  for (const [x, , z] of stairs)
    for (const side of [-.5, 0, .5]) expect(hits(x + side, z, .52)).toBe(false)
  for (let x = -146.42; x < -143.6; x += .1) expect(hits(x, 140.65, .52)).toBe(false)
  for (let x = -144.44; x < -136.36; x += .1) expect(hits(x, 136.11, .52)).toBe(false)
  for (let z = 128.2; z < 147; z += .1) expect(hits(-144.44, z, .52)).toBe(false)
  for (const [x, z] of [[-145.423, 129.444], [-143.8, 130.26], [-142.83, 137.08],
    [-145.31, 138.58], [-138.3, 133.4]])
    expect(hits(x, z, .52), `${x},${z}`).toBe(false)
})

test('changing the building datum translates every terrace vertex with it', () => {
  const raised = drawn(lab.base + 1.74)
  let error = 0
  for (let i = 0; i < b.count; i++) error = Math.max(error, Math.abs(raised.p[3*i+1] - b.p[3*i+1] - 1.74))
  expect(error).toBeLessThan(.00001)
})
