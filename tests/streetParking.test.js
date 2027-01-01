import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import * as T from 'three'
import campus from '../public/data/campus.json'
import { Batch } from '../src/engine/build'
import { terrainBuffers, terrainGrid } from '../src/engine/terrainGrid'
import { inside } from '../src/engine/polygons'
import { crossingPaint } from '../src/materials/surfacePixels'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { parkCars, parkedVehicle } from '../src/world/grounds/motorcourt'
import { parkingBarrier, parks, streetCars } from '../src/world/grounds/parking'
import { wilsonCrossing } from '../src/world/grounds/roadMarkings'
import { cartHalfWidth } from '../src/gameplay/cartStops'

const roads = campus.surfaces.filter((s) => s[0] === 'Road')
const drives = campus.surfaces.filter((s) => s[0] === 'Driveway')
// Road and driveway polygons use the even-odd rule for their islands.
const within = (list, x, z) =>
  list.some(([, ...rings]) => rings.filter((r) => inside(r, x, z)).length % 2 === 1)

const halfLength = (car) => (car.model === 2 ? 2 : 2.29)
// u is to the car's right, v runs from its nose to its tail.
const at = ({ x, z, angle }, u, v) => [
  x + Math.cos(angle) * u - Math.sin(angle) * v,
  z + Math.sin(angle) * u + Math.cos(angle) * v,
]
const along = (street) => streetCars.filter((car) => car.street === street)
function hitsStreetCar(x, z, pad) {
  return streetCars.some((car) => {
    const u = (x - car.x) * Math.cos(car.angle) + (z - car.z) * Math.sin(car.angle)
    const v = (z - car.z) * Math.cos(car.angle) - (x - car.x) * Math.sin(car.angle)
    return Math.abs(u) < 0.91 + pad && Math.abs(v) < halfLength(car) + pad
  })
}

test('Wilson is lined with cars, California and Holliston more loosely', () => {
  expect(along('Wilson').length).toBeGreaterThan(110)
  expect(along('Wilson').length).toBeLessThan(200)
  expect(along('California').length).toBeGreaterThan(25)
  expect(along('California').length).toBeLessThan(80)
  expect(along('Holliston').length).toBeGreaterThan(20)
  expect(along('Holliston').length).toBeLessThan(70)
  expect(streetCars.length).toBeLessThan(300)
})

test('each car stands on the asphalt, kerb on its right, as traffic keeps right', () => {
  for (const car of streetCars) {
    const half = halfLength(car)
    for (const u of [-0.91, 0.91])
      for (const v of [-half, half])
        expect(within(roads, ...at(car, u, v)), JSON.stringify(car)).toBe(true)
    expect(within(roads, ...at(car, 1.6, 0)), 'kerb ' + JSON.stringify(car)).toBe(false)
    expect(within(roads, ...at(car, -2.6, 0)), 'lane ' + JSON.stringify(car)).toBe(true)
  }
})

test('drive mouths stay open', () => {
  for (const car of streetCars) {
    const reach = halfLength(car) + 0.6
    for (let v = -reach; v <= reach; v += 0.4)
      for (const u of [0, 1.7])
        expect(within(drives, ...at(car, u, v)), JSON.stringify(car)).toBe(false)
  }
})

test('crosswalks and stop bars are clear, with room to see past the last car', () => {
  const painted = []
  const stack = []
  let m = [1, 0, 0, 1, 0, 0]
  const c = {
    save: () => stack.push(m),
    restore: () => (m = stack.pop()),
    translate(x, z) {
      const [a, b, d, e, f, g] = m
      m = [a, b, d, e, f + a * x + d * z, g + b * x + e * z]
    },
    rotate(turn) {
      const [a, b, d, e, f, g] = m, u = Math.cos(turn), v = Math.sin(turn)
      m = [a * u + d * v, b * u + e * v, d * u - a * v, e * u - b * v, f, g]
    },
    fillRect(x, z, w, h) {
      const [a, b, d, e, f, g] = m
      for (let i = 0; i <= 1; i += 0.25)
        for (let j = 0; j <= 1; j += 0.25) {
          const p = x + i * w, q = z + j * h
          painted.push([a * p + d * q + f, b * p + e * q + g])
        }
    },
    // The hill crossings are off these three streets.
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {},
  }
  crossingPaint(c)
  wilsonCrossing(c)
  expect(painted.length).toBeGreaterThan(1000)
  for (const [x, z] of painted) expect(hitsStreetCar(x, z, 2), [x, z].join()).toBe(false)
})

test('mapped walks, cart routes and driving lanes pass every parked car', () => {
  for (const [line, , kind] of alignPaths(campus.paths))
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [X, Z] = line[i]
      const n = Math.max(1, Math.ceil(Math.hypot(X - x, Z - z) / 0.4))
      // A campus walker keeps .45 m either side of a footway, padded by .55.
      const pad = kind === 'footway' ? 1 : cartHalfWidth
      for (let k = 0; k <= n; k++) {
        const u = x + ((X - x) * k) / n, v = z + ((Z - z) * k) / n
        expect(hitsStreetCar(u, v, pad), [kind, u, v].join()).toBe(false)
      }
    }
  // A cart also fits between the rows on the narrow street.
  for (const car of along('Holliston'))
    expect(parkingBarrier(...at(car, -3.4, 0), 0, cartHalfWidth)).toBe(false)
})

test('street cars are solid to about roof height and do not touch one another', () => {
  for (const car of streetCars) {
    expect(parkingBarrier(car.x, car.z, 0, 0.27)).toBe(true)
    expect(parkingBarrier(car.x, car.z, 3, 0.27)).toBe(false)
  }
  for (const a of streetCars)
    for (const b of streetCars) {
      if (a === b || Math.hypot(a.x - b.x, a.z - b.z) > 8) continue
      for (const u of [-0.91, 0, 0.91])
        for (const v of [-halfLength(b), 0, halfLength(b)]) {
          const [x, z] = at(b, u, v)
          const s = (x - a.x) * Math.cos(a.angle) + (z - a.z) * Math.sin(a.angle)
          const t = (z - a.z) * Math.cos(a.angle) - (x - a.x) * Math.sin(a.angle)
          expect(Math.abs(s) > 1.05 || Math.abs(t) > halfLength(a) + 0.35).toBe(true)
        }
    }
})

const distant = [0, 1, 2].map((model) => parkedVehicle(Batch, model, true))

test('the distant model keeps the outline in under half the triangles', () => {
  for (const [model, { geometry }] of distant.entries()) {
    const full = parkedVehicle(Batch, model).geometry
    expect(geometry.attributes.position.count / 3).toBeLessThan(260)
    expect(geometry.attributes.carFinish.count).toBe(geometry.attributes.position.count)
    full.computeBoundingBox()
    geometry.computeBoundingBox()
    for (const end of ['min', 'max'])
      for (const axis of ['y', 'z'])
        expect(geometry.boundingBox[end][axis]).toBeCloseTo(full.boundingBox[end][axis], 0)
  }
})

beforeAll(() => {
  const context = new Proxy({}, { get: (target, key) => target[key] ?? (() => ({ addColorStop() {} })) })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
})
afterAll(() => vi.unstubAllGlobals())

test('only nearby street cars are drawn in full detail', () => {
  const scene = new T.Scene()
  const axis = (from, to) => Array.from({ length: (to - from) / 8 + 1 }, (_, i) => from + 8 * i)
  const grid = terrainGrid(terrainBuffers(axis(-400, 400), axis(-400, 600), () => 0))
  parkCars(scene, Batch, grid, { value: null }, { value: 0 })
  const named = (name) => scene.children.filter((m) => m.name === name)
  const near = named('street cars'), far = named('street cars far'), shade = named('street car shade')
  const count = (meshes) => meshes.reduce((sum, m) => sum + m.count, 0)
  expect(count(near)).toBe(streetCars.length)
  expect(count(far)).toBe(streetCars.length)
  expect(count(shade)).toBe(streetCars.length)

  const car = along('Wilson')[0]
  const eye = new T.Vector3(car.x, 1.7, car.z)
  for (const mesh of [...near, ...far]) mesh.userData.range(eye, false, false)
  const drawn = (meshes) => meshes.filter((m) => m.visible)
  // Never both for the same stretch of kerb.
  for (let i = 0; i < near.length; i++) expect(near[i].visible && far[i].visible).toBe(false)
  expect(count(drawn(near))).toBeGreaterThan(0)
  expect(count(drawn(near))).toBeLessThan(streetCars.length / 3)
  expect(count(drawn(far))).toBeGreaterThan(count(drawn(near)))
  // Lots keep their own cars.
  expect(parks.flatMap((lot) => lot.cars).length).toBeGreaterThan(200)
})
