import { fountainClock } from '../src/world/grounds/flow'
import { glanville, basinRadius, glanvilleBarrier } from '../src/world/beckman/glanvillePlan'
import campus from '../public/data/campus.json'
import { basinGeometry } from '../src/world/grounds/relief'
import { courtFountain } from '../src/world/beckman/beckmanCourt'
import { expect, test } from 'vitest'
import { Scene, PerspectiveCamera } from 'three'
import { auditoriumApron, inFountain, deck } from '../src/world/beckman/beckman'

test('each Beckman basin excludes trees and contains the animated spray', () => {
  const scene = new Scene()
  auditoriumApron(scene, { cyl(){}, box(){}, quad(){} }, () => deck)
  expect(scene.children).toHaveLength(4)
  for (const plume of scene.children) {
    const {x,z} = plume.position
    expect(inFountain(x + 3,z)).toBe(true)
    expect(inFountain(x + 5,z)).toBe(false)
    // Positions are nozzle coordinates. Sample the shader's ballistic arc.
    const {position, path, flight} = plume.geometry.attributes
    let peak = 0, radius = 0, bottom = Infinity
    for (let i = 0; i < position.count; i++) {
      for (const t of [0, .5, 1]) {
        const x = position.getX(i) + path.getX(i) * t
        const z = position.getZ(i) + path.getZ(i) * t
        const y = position.getY(i) + path.getY(i) * t + 4 * flight.getZ(i) * t * (1-t)
        peak = Math.max(peak, y)
        bottom = Math.min(bottom, y)
        radius = Math.max(radius, Math.hypot(x, z))
      }
    }
    expect(bottom).toBeGreaterThanOrEqual(0)
    expect(peak).toBeGreaterThan(3)
    expect(radius).toBeLessThan(2.94)
  }
})

test('four separate auditorium mirrors share one plane and stay inside their rims', () => {
  const scene = new Scene()
  const basins = auditoriumApron(scene, { cyl(){}, box(){}, quad(){} }, () => deck)
  const { geometry, origin } = basinGeometry(basins)
  expect(origin.y).toBeCloseTo(deck + .45)
  expect(geometry.index.count).toBe(4 * 24 * 3)
  const p = geometry.attributes.position
  basins.forEach(({ x, z }, i) => {
    for (let j = 0; j < 25; j++) {
      const k = i * 25 + j
      const r = Math.hypot(origin.x + p.getX(k) - x, origin.z - p.getY(k) - z)
      expect(r).toBeCloseTo(j ? 2.91 : 0)
    }
    for (const k of geometry.index.array.slice(i*72, (i+1)*72))
      expect(Math.floor(k/25)).toBe(i)
  })
})

test('Glanville water follows the mapped four-lobed basin and clears its outside wall', () => {
  const scene = new Scene()
  const basin = courtFountain(scene, { quad() {} }, () => 3)
  const { geometry, origin } = basinGeometry([basin])
  const surface = campus.surfaces.find(
    ([k, p]) => k === 'water' && Math.abs(p[0][0] + 131) < 4 && Math.abs(p[0][1] + 166) < 4,
  )
  const { position } = geometry.attributes
  expect(origin.y).toBeCloseTo(3.256)
  for (const [i, axis] of ['x', 'z'].entries()) {
    const values = surface[1].map((p) => p[i])
    expect(Math.abs((Math.min(...values) + Math.max(...values)) / 2 - origin[axis])).toBeLessThan(
      0.04,
    )
    const radius = (Math.max(...values) - Math.min(...values)) / 2
    expect(Math.abs(position.getComponent(1 + (i * basin.segments) / 4, i) - radius)).toBeLessThan(
      0.025,
    )
  }
  const stone = scene.children.find((o) => o.name === 'Glanville granite')
  stone.geometry.computeBoundingBox()
  const { max, min } = stone.geometry.boundingBox
  expect(max.x - min.x).toBeGreaterThan(1.33)
  expect(max.x - min.x).toBeLessThan(1.6)
  expect(max.y + stone.position.y - 3).toBeCloseTo(2.23, 1)
  expect(scene.children.some((o) => o.isPoints)).toBe(false)
  const camera = new PerspectiveCamera()
  camera.position.set(basin.x, 4.4, basin.z + 5)
  camera.updateMatrixWorld()
  expect(fountainClock(scene)(5000, camera, false)).toBe(true)
  camera.position.z += 320
  camera.updateMatrixWorld()
  expect(fountainClock(scene)(8000, camera, false)).toBe(false)
  expect(stone.visible).toBe(true)
})

test('the coping and granite stop a camera but leave room for the fountain loop', () => {
  const { x, z } = glanville
  for (let j = 0; j < 128; j++) {
    const a = (Math.PI * j) / 64,
      c = Math.cos(a),
      s = Math.sin(a)
    const r = basinRadius(a, glanville.rim)
    expect(glanvilleBarrier(x + (r - 0.001) * c, z + (r - 0.001) * s, 0.16, 0)).toBe(true)
    expect(glanvilleBarrier(x + (r + 0.001) * c, z + (r + 0.001) * s, 0.16, 0)).toBe(false)
  }
  for (const pad of [0.22, 0.52, 0.365]) {
    for (let j = 0; j < 128; j++) {
      const a = (Math.PI * j) / 64,
        c = Math.cos(a),
        s = Math.sin(a)
      const r = basinRadius(a, glanville.rim)
      expect(glanvilleBarrier(x + r * c, z + r * s, 0.17, pad)).toBe(true)
      expect(
        glanvilleBarrier(x + (r + pad + 0.275) * c, z + (r + pad + 0.275) * s, 0.16, pad),
      ).toBe(false)
    }
    expect(glanvilleBarrier(x, z, 2.14, pad)).toBe(true)
    expect(glanvilleBarrier(x, z, 2.44, pad)).toBe(false)
    expect(glanvilleBarrier(x + 1.57, z, 1.12, pad)).toBe(false)
  }
  const [ring] = campus.paths[378]
  for (let i = 1; i < ring.length; i++) {
    const [u, v] = ring[i - 1],
      [U, V] = ring[i]
    for (let j = 0; j < 16; j++)
      expect(glanvilleBarrier(u + ((U - u) * j) / 16, v + ((V - v) * j) / 16, 0, 0.52)).toBe(false)
  }
})
