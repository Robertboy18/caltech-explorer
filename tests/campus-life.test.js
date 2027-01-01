import {
  pitchDetails,
  courtBarrier,
  straight,
  radius,
  track,
} from '../src/world/athletics/athletics'
import { plazaBarrier, plazaGrade } from '../src/world/grounds/plazas'
import { expect, test } from 'vitest'
import * as T from 'three'
import { goals, fieldBarrier } from '../src/world/athletics/fields'
import { swims, turtles } from '../src/world/throop/turtles'
import { pondRing } from '../src/world/throop/garden'
import { inside, obscured } from '../src/gameplay/geo'
import { response } from '../src/gameplay/slosh'
import { northGrade } from '../src/world/hall/mall'
import { schedule, student } from '../src/gameplay/students'
import { tileMesh } from '../src/engine/distance'
import data from '../public/data/campus.json'
import rows from '../public/data/hm.json'

test('goals have open fronts and solid rear nets, fences have walkable gates', () => {
  expect(goals.length).toBe(4)
  for (const { a, b, c, d } of goals) {
    expect(fieldBarrier((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)).toBe(false)
    expect(fieldBarrier((c[0] + d[0]) / 2, (c[1] + d[1]) / 2)).toBe(true)
  }
  for (const z of [306, 361]) expect(fieldBarrier(-59, z, 0, 0.64)).toBe(false)
  expect(fieldBarrier(-131, 271)).toBe(true)
  expect(fieldBarrier(-59, 320)).toBe(true)
  expect(fieldBarrier(-59, 320, 7)).toBe(false)
  expect(fieldBarrier(-133, 392, 0, 0.64)).toBe(false)
})
test('the mall climbs through the terraces toward the auditorium', () => {
  const levels = [5, -14, -20, -28, -32, -80, -120].map((z) =>
    northGrade(-22, z, 0),
  )
  expect(levels).toEqual([...levels].sort((a, b) => a - b))
  expect(levels.at(-1) - levels[0]).toBeGreaterThan(2)
})
test('all swimming loops stay in the pond and cull outside the garden', () => {
  const ring = pondRing(data)
  for (const [x, z, w, h] of swims)
    for (let i = 0; i < 128; i++) {
      const a = (i * Math.PI) / 64
      expect(inside(ring, x + w * Math.cos(a), z + h * Math.sin(a))).toBe(true)
    }
  const scene = new T.Scene(),
    swim = turtles(scene)
  expect(swim(0, { x: 8, z: 104 })).toBe(true)
  expect(swim(1, { x: -130, z: 380 })).toBe(false)
})
test('recorded acceleration excites a bounded response and a free wave decays', () => {
  const y = response(rows, 50, 8, 8, 0.8)
  const peak = Math.max(...y.flat().map(Math.abs))
  expect(peak).toBeGreaterThan(0)
  expect(Number.isFinite(peak)).toBe(true)
  const decay = response(
    Array.from({ length: 2000 }, (_, i) => [0, 0, 0, i === 0 ? 1 : 0, 0]),
    50,
    8,
    8,
    0.8,
  )
  expect(decay.every(([, z]) => z === 0)).toBe(true)
  expect(Math.max(...decay.slice(-200).map(([x]) => Math.abs(x)))).toBeLessThan(
    0.001,
  )
})
test('student names are stable across time slots', () => {
  expect(
    new Set(Array.from({ length: 80 }, (_, i) => student(i).name)).size,
  ).toBe(80)
  expect([9, 14, 18, 23, 2].map(schedule)).toEqual([0, 1, 2, 3, 3])
})
test('spatial tiles preserve every index and share the original vertex buffers', () => {
  const scene = new T.Scene(),
    geo = new T.PlaneGeometry(80, 80, 10, 10)
  tileMesh(scene, new T.Mesh(geo), 10)
  expect(scene.children.length).toBeGreaterThan(1)
  expect(scene.children.reduce((s, m) => s + m.geometry.index.count, 0)).toBe(
    geo.index.count,
  )
  for (const m of scene.children)
    expect(m.geometry.attributes.position).toBe(geo.attributes.position)
})
import { packHeights, unpackHeights } from '../src/engine/heights'
import { readFileSync } from 'node:fs'
test('the full terrain round trips to the centimetre', () => {
  const bytes = readFileSync('public/data/relief.bin')
  const levels = new Int16Array(
    bytes.buffer,
    bytes.byteOffset,
    bytes.length / 2,
  )
  expect(
    Buffer.from(unpackHeights(packHeights(levels)).buffer).equals(bytes),
  ).toBe(true)
})
import { bounds, buildingIndex, occupied } from '../src/gameplay/geo'
test('indexed collisions match the footprint scan at every campus building', () => {
  const buildings = data.buildings.map((b) => ({
    ...b,
    bounds: bounds(b.p),
    base: 0,
    top: b.h,
  }))
  const lookup = buildingIndex(buildings)
  for (const b of buildings) {
    const [a, c, r, d] = b.bounds
    for (const [x, z] of [
      [a, c],
      [(a + r) / 2, (c + d) / 2],
      [r, d],
    ])
      expect(lookup(x, z)).toBe(occupied(buildings, x, z))
  }
})

test('Browne stairs leave both approaches clear for walking and cycling', () => {
  for (const [z, rail] of [
    [4.05, 5.44],
    [21.24, 22.46],
  ]) {
    expect(plazaGrade(149.5, z, 0)).toBeCloseTo(-1.39)
    expect(plazaGrade(153.46, z, 0)).toBeCloseTo(-0.03)
    for (const pad of [0.22, 0.55]) {
      for (let x = 146; x < 155; x += 0.1)
        expect(plazaBarrier(x, z, 0, pad)).toBe(false)
      expect(plazaBarrier(151, rail, 0, pad)).toBe(true)
      expect(plazaBarrier(139.2, 10.7, 0, pad)).toBe(true)
      expect(plazaBarrier(145, 13, 0, pad)).toBe(false)
    }
  }
})

test('Browne has a clear aisle between the timber tables and glass doors', () => {
  for (let z = 4; z < 22; z += 0.1)
    expect(plazaBarrier(157.1, z, 0, 0.55)).toBe(false)
  expect(plazaBarrier(150.4, 7.8, 0, 0.22)).toBe(true)
  expect(plazaBarrier(154.95, 10.55, 0, 0.22)).toBe(true)
})

test('Fox Stanton has eight sprint lanes and a 400 m inside lap', () => {
  expect(2 * straight + 2 * Math.PI * (radius + 0.3)).toBeCloseTo(400)
  const labels = []
  const c = new Proxy(
    { fillText: (n) => labels.push(n) },
    { get: (obj, key) => obj[key] ?? (() => {}) },
  )
  track(c, true)
  expect(labels).toEqual(['1', '2', '3', '4', '5', '6', '7', '8'])
})
test('planters and the Poly sign are solid while the gym exit stays open', () => {
  expect(courtBarrier(-176, 401.2, 0, 0.55)).toBe(false)
  expect(courtBarrier(-178.55, 403.75, 1.57, 0.22)).toBe(true)
  expect(courtBarrier(-178.55, 403.75, 2.2, 0.22)).toBe(false)
  expect(courtBarrier(-180, 403.5, 0, 0.55)).toBe(true)
  expect(courtBarrier(-181.6, 405.65, 0, 0.55)).toBe(false)
  expect(courtBarrier(-267, 210, 0, 0.55)).toBe(true)
})

test('labels stop at intervening walls but remain visible on their own building', () => {
  const camera = { x: 0, z: 0, y: 2 },
    target = { x: 120, z: 0, y: 6 }
  const hall = {},
    block = {}
  const lookup = (x, z, y = 0) =>
    x > 90 ? hall : x > 30 && x < 50 && y < 12 ? block : null
  expect(obscured(lookup, camera, target)).toBe(true)
  expect(obscured(lookup, { ...camera, y: 45 }, target)).toBe(false)
  expect(obscured(lookup, { ...camera, x: 55 }, target)).toBe(false)
})
test('both penalty arcs meet the outer edges of their boxes', () => {
  const boxes = [],
    arcs = []
  pitchDetails(
    new Proxy(
      { strokeRect: (...v) => boxes.push(v), arc: (...v) => arcs.push(v) },
      { get: (o, k) => o[k] ?? (() => {}) },
    ),
  )
  expect(
    boxes.filter((v) => Math.abs(v[2]) === 16.5 && v[3] === 40.32),
  ).toHaveLength(2)
  expect(
    boxes.filter((v) => Math.abs(v[2]) === 5.5 && v[3] === 18.32),
  ).toHaveLength(2)
  for (const [x, , r, a, b] of arcs.filter((v) => v[0] === 39 && v[2] > 1)) {
    for (const angle of [a, b])
      expect(x + r * Math.cos(angle)).toBeCloseTo(33.5)
  }
})
