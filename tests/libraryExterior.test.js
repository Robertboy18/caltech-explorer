import { test, expect } from 'vitest'
import { BoxGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { stepIndex } from '../src/gameplay/stairs'
import { createContacts } from '../src/gameplay/contacts'
import { fairchild } from '../src/world/fairchild/fairchildExterior'
import { libraryRoof, libraryHeight, libraryPeak } from '../src/world/fairchild/fairchildRoof'
import { libraryWindows, libraryOrigin } from '../src/world/fairchild/fairchildPlan'
import { grid } from './terrainFixture'

test('both sloping approaches meet the west landing and stay between their planters', () => {
  const steps = stepIndex(),
    contacts = createContacts()
  fairchild(
    { box() {}, quad() {}, cyl() {}, tread: steps.add, contacts, steps },
    { base: -1.93 },
    grid.elevation,
  )
  const floor = (x, z) => steps.height(x, z, grid.elevation(x, z))
  for (const s of [-1, 1]) {
    for (const x of [35.22, 35.98, 36.71]) {
      let previous = floor(x, libraryOrigin.z)
      for (let i = 1; i <= 274; i++) {
        const z = libraryOrigin.z + s * 0.05 * i
        const y = floor(x, z)
        expect(Math.abs(y - previous), [x, z].join(',')).toBeLessThan(0.059)
        if (x === 35.98) expect(contacts.hits(x, z, 0.52, y + 0.02, y + 1.7)).toBe(false)
        previous = y
      }
    }
    for (const [x, d] of [
      [34.92, 2.162],
      [34.59, 7],
      [37.32, 10],
      [36.87, 1.62],
    ]) {
      const z = libraryOrigin.z + s * d
      expect(contacts.hits(x, z, 0.22, floor(x, z), 1.46)).toBe(true)
    }
  }
  for (let x = 31.34; x <= 37; x += 0.065) {
    const y = floor(x, libraryOrigin.z)
    expect(contacts.hits(x, libraryOrigin.z, 0.52, y + 0.01, y + 1.71)).toBe(false)
  }
  expect(contacts.hits(36.66, 42.215, 0.22, -0.32, 1.72)).toBe(true)
})

test('the arch clears the bike and catches a flying camera beneath the projecting windows', () => {
  const steps = stepIndex(),
    contacts = createContacts()
  fairchild(
    { box() {}, quad() {}, cyl() {}, tread: steps.add, contacts, steps },
    { base: -1.93 },
    grid.elevation,
  )
  const hit = (x, eye, dz = 0) => contacts.hits(x, libraryOrigin.z + dz, 0.22, eye - 1, eye + 0.37)
  expect(hit(37, 2.56)).toBe(false)
  expect(hit(37, 2.56, 1)).toBe(true)
  for (const eye of [3.3, 4.5, 5.5, 7.6]) expect(hit(37, eye)).toBe(true)
  expect(hit(37, 9)).toBe(false)
  for (const dz of [0, 0.5, -0.5])
    expect(contacts.hits(37, libraryOrigin.z + dz, 0.52, -0.33, 1.77)).toBe(false)
  expect(hit(53.51, 1.67)).toBe(false)
  expect(hit(53.51, 2.89)).toBe(true)
})

test('rows fit between the floor boundaries and provide one opening at each entrance', () => {
  for (const side of [-1, 1])
    for (const level of [1, 2, 3]) {
      const row = libraryWindows(level, side)
      let previous = -21
      for (const { z, width } of row) {
        expect(z - width / 2).toBeGreaterThan(previous)
        previous = z + width / 2
      }
      expect(previous).toBeLessThan(21)
      expect(row.filter((w) => w.door)).toHaveLength(level === 1 ? 1 : 0)
    }
})

test('the flight surface follows the rendered deck, sloping tile, court and skylight', () => {
  const material = new MeshBasicMaterial({ side: DoubleSide }),
    geometry = new BoxGeometry()
  const roofs = []
  libraryRoof({
    box(x, y, z, w, h, d, color, ry = 0, rz = 0, rx = 0) {
      const mesh = new Mesh(geometry, material)
      mesh.position.set(x, y, z)
      mesh.scale.set(w, h, d)
      mesh.rotation.set(rx, ry, rz, 'YXZ')
      mesh.updateMatrixWorld()
      roofs.push(mesh)
    },
    quad() {}, // Vertical gable ends
  })
  for (const [x, z] of [
    [45.48, 39.27],
    [45.48, 46.89],
    [47.16, 37],
    [43, 37],
    [39.98, 25],
    [53, 46],
    [44, 22.71],
    [50, 47],
  ]) {
    const ray = new Raycaster(new Vector3(x, 22, z), new Vector3(0, -1, 0))
    const top = ray.intersectObjects(roofs, false)[0].point.y
    expect(top).toBeLessThanOrEqual(libraryPeak + 0.001)
    expect(Math.abs(libraryHeight(x, z) - top), [x, z].join(',')).toBeLessThan(0.12)
  }
  for (const z of [24.46, 45.21, 48.58, 54.08]) {
    const ray = new Raycaster(new Vector3(libraryOrigin.x, 22, z), new Vector3(0, -1, 0))
    expect(ray.intersectObjects(roofs, false)[0].point.y).toBeCloseTo(15.236, 3)
  }
  geometry.dispose()
  material.dispose()
})
