import * as T from 'three'
import { test, expect } from 'vitest'
import { stairBarrier, stairTower, stairTreads } from '../src/world/annenberg/annenberg'
import { isWindow, reflects } from '../src/materials/glazing'

const cheek = '#34363b', rail = '#283237', beam = '#596165'
const middle = 107.58, treadEdge = 106.46, foot = -.3
const material = new T.MeshBasicMaterial({ side: T.DoubleSide })

function add(scene, geometry, color) {
  const mesh = new T.Mesh(geometry, material)
  mesh.userData.color = color
  scene.add(mesh)
}

function model() {
  const scene = new T.Group(), ground = x => x < 110 ? foot : 0
  const batch = {
    // Match the box placement in Batch.shape.
    box(x, y, z, w, h, d, color, ry = 0, rz = 0, rx = 0) {
      const turn = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
      add(scene, new T.BoxGeometry(w, h, d).applyQuaternion(turn).translate(x, y, z), color)
    },
    tread(...args) { this.box(...args) },
    quad(a, b, c, d, color) {
      const points = [a, b, c, a, c, d].map(p => new T.Vector3(...p))
      add(scene, new T.BufferGeometry().setFromPoints(points), color)
    },
  }
  stairTower(batch, batch, ground)
  stairTreads(batch, ground)
  return scene
}

const scene = model()
const cast = (x, y, z, dir) => new T.Raycaster(
  new T.Vector3(x, y, z), new T.Vector3(dir, 0, 0)).intersectObjects(scene.children)
const color = hit => hit.object.userData.color

// Walking level along each west flight, then across its landing.
const stations = [[foot, 3.85], [3.85, 7.7]].flatMap(([y, Y], i) => {
  const z = -219.57 - i * 11.25
  return [
    ...[.09, .31, .52, .73, .94].map(t => [y + (Y - y) * t, z - t * 9.25]),
    ...[.3, 1, 1.7].map(d => [Y, z - 9.25 - d]),
  ]
})

test('a dark cheek covers the outside of both west flights and landings', () => {
  for (const [level, z] of stations) for (const h of [-.4, .05, .4, 1]) {
    const hits = cast(106.2, level + h, z, 1), at = `${h} m above the walk at ${z}`
    expect(color(hits[0]), at).toBe(cheek)
    expect(hits[0].point.x, at).toBeLessThan(treadEdge)
    expect(stairBarrier(hits[0].point.x, z), at).toBe(true)
    // Nothing behind the cheek may share its depth.
    const next = hits.find(hit => color(hit) !== cheek)
    expect(next.distance - hits[0].distance, at).toBeGreaterThan(.03)
  }
})

test('the west grasp rail and the inside of the stairs stay uncovered', () => {
  for (const [level, z] of stations) {
    expect(color(cast(106.2, level + 1.12, z, 1)[0]), `rail at ${z}`).toBe(rail)
    for (const h of [.4, .9])
      expect(color(cast(middle, level + h, z, -1)[0]), `inside at ${z}`).toBe(beam)
  }
})

test('the cheek is opaque and stays off the east stairs', () => {
  expect(isWindow(reflects(cheek))).toBe(false)
  const faces = scene.children.filter(mesh => mesh.userData.color === cheek)
  expect(faces).toHaveLength(4)
  for (const { geometry } of faces) {
    geometry.computeBoundingBox()
    expect(geometry.boundingBox.max.x).toBeLessThan(treadEdge)
  }
})
