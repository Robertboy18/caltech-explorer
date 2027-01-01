import { expect, test, vi } from 'vitest'
import campus from '../public/data/campus.json'
import { inside } from '../src/engine/polygons'
import { createContacts } from '../src/gameplay/contacts'
import { reflects } from '../src/materials/glazing'
import { inSchlingerSign, schlingerMarker, schlingerSign } from '../src/world/chemistry/schlingerWalk'
import { spaldingTerrace } from '../src/world/spalding/spalding'
import { cornerChips } from '../src/world/wilson/wilsonMarkers'

// A batch which keeps its boxes and solids and ignores the rest.
function recorder() {
  const boxes = [],
    solids = createContacts()
  const known = { box: (...args) => boxes.push(args), steps: { solids }, contacts: undefined }
  const b = new Proxy(known, { get: (target, key) => (key in target ? target[key] : () => {}) })
  return { b, boxes, solids }
}
const channels = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))

const { x, z, yaw, length, depth } = schlingerSign
// u runs along the wall, w out from its lettered face.
const spot = (u, w) => [x + u * Math.cos(yaw) + w * Math.sin(yaw), z - u * Math.sin(yaw) + w * Math.cos(yaw)]

test('the Wilson corner name wall is pale exposed aggregate', () => {
  const { b, boxes } = recorder()
  spaldingTerrace(b, () => 0)
  const wall = boxes.find(([u, , v, , , d]) => Math.abs(u + 219.55) < 0.01 && Math.abs(v - 219.3) < 0.01 && d > 6)
  const color = wall[6]
  expect(reflects(color)).toBe(11)
  // Pale and close to neutral, as at EKd2U2vM5dw 56 s.
  const [r, g, blue] = channels(color)
  expect(Math.min(r, g, blue)).toBeGreaterThan(180)
  expect(r - blue).toBeLessThan(30)
})

test('its stone chips show on both faces, from one small tile', () => {
  const context = new Proxy({}, { get: (target, key) => target[key] ?? (() => {}) })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  const chips = cornerChips(() => 0)
  vi.unstubAllGlobals()
  const { position, normal } = chips.geometry.attributes
  const faces = new Set()
  for (let i = 0; i < position.count; i++) {
    // Just proud of one face of the .32 m wall, looking away from it.
    const side = Math.sign(normal.getX(i))
    expect(position.getX(i)).toBeCloseTo(-219.55 + side * 0.163, 3)
    faces.add(side)
  }
  expect([...faces].sort()).toEqual([-1, 1])
  expect(position.count).toBe(12)
  expect(chips.material.map.image.width).toBeLessThanOrEqual(256)
  expect(chips.userData.range).toBeTypeOf('function')
})

test('Schlinger has a low red-brown wall with its name in the south bed', () => {
  const { b, boxes, solids } = recorder()
  const signs = []
  schlingerMarker(b, () => 0, (...args) => signs.push(args))
  const wall = boxes.find((box) => Math.abs(box[3] - length) < 0.01 && Math.abs(box[5] - depth) < 0.01)
  expect(wall[1] + wall[4] / 2).toBeGreaterThan(0.9)
  expect(wall[1] + wall[4] / 2).toBeLessThan(1.4)
  expect(boxes.some((box) => {
    const [r, g, blue] = channels(box[6])
    return r > 1.4 * g && g > blue && box[3] > 0.75 * length
  })).toBe(true)

  const words = []
  const ctx = { fillText: (text) => words.push(text) }
  for (const sign of signs) sign[4](ctx, 1536, 170)
  expect(words).toEqual(['WARREN AND KATHARINE SCHLINGER LABORATORY', 'Chemistry and Chemical Engineering'])

  for (const u of [-length / 2 + 0.1, 0, length / 2 - 0.1]) {
    expect(solids.hits(...spot(u, 0), 0.22, 0, 1.8), 'solid ' + u).toBeTruthy()
    for (const w of [-0.8, 0.8]) expect(solids.hits(...spot(u, w), 0.22, 0, 1.8), 'beside ' + u).toBeFalsy()
  }
})

test('the name wall stands in planting, clear of every walk', () => {
  const paved = campus.surfaces.filter(([kind]) => kind === 'Path' || kind === 'Driveway')
  for (let u = -length / 2; u <= length / 2; u += 0.2) {
    const [a, c] = spot(u, 0)
    expect(paved.some(([, ...rings]) => rings.filter((r) => inside(r, a, c)).length % 2)).toBe(false)
    for (const [line] of campus.paths)
      for (let i = 1; i < line.length; i++) {
        const [p, q] = line[i - 1], [s, t] = line[i]
        const k = Math.max(0, Math.min(1, ((a - p) * (s - p) + (c - q) * (t - q)) / ((s - p) ** 2 + (t - q) ** 2 || 1)))
        expect(Math.hypot(a - p - k * (s - p), c - q - k * (t - q))).toBeGreaterThan(1.5)
      }
  }
})

test('the tree behind it grows clear of the wall', () => {
  const { b, solids } = recorder()
  schlingerMarker(b, () => 0, () => {})
  // Planted at (-117, -24) in engine/build.js; .45 m covers its trunk.
  expect(solids.hits(-117, -24, 0.45, 0, 1.8)).toBeFalsy()
})

test('planting keeps off the lettering', () => {
  for (const u of [-length / 2, 0, length / 2])
    for (const w of [-0.4, 0, 1, 2]) expect(inSchlingerSign(...spot(u, w)), [u, w].join()).toBe(true)
  for (const [u, w] of [[0, 4], [0, -2], [length, 0]]) expect(inSchlingerSign(...spot(u, w))).toBe(false)
})
