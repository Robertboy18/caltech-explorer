import { expect, test } from 'vitest'
import { ShapeUtils, Vector2 } from 'three'
import data from '../public/data/campus.json'
import { buildingIndex, inside, obscured, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { facadeBay } from '../src/world/houses/facades'
import { houseRoofs } from '../src/world/houses/tileRoofs'
import {
  ledge, lowDeck, northEndHeight, northFeatures, northLedge, stepEaves, stepRoof, stepWalls, wallSpans,
} from '../src/world/houses/northHouseRoofs'
import { placeBuilding } from '../src/world/kit/foundations'
import { flightPanels } from '../scripts/flight-panels.mjs'
import { roofSamples, topSurface } from './roofSamples'
import { grid } from './terrainFixture'

const mapped = code => data.buildings.find(o => o.code === code)
const drawn = { '053': roofSamples('053'), '054': roofSamples('054') }
for (const site of Object.values(drawn)) site.top = topSurface(site)
const page = drawn['053'].o, lloyd = drawn['054'].o
const index = buildingIndex([page, lloyd])
const dry = () => false
const flying = (x, z, eye) => flightBlocked(index, dry, grid.elevation, x, z, eye)

const ringArea = p => Math.abs(p.reduce((sum, [x, z], i) => {
  const [X, Z] = p[(i + 1) % p.length]
  return sum + x * Z - X * z
}, 0)) / 2

function recorder() {
  return {
    count: 0, vertices: [], quads: [], boxes: [],
    vertex(...p) { this.vertices.push(p); this.count++ },
    quad(...q) { this.quads.push(q); this.count += 6 },
    box(...a) { this.boxes.push(a); this.count += 36 },
    shade() {},
  }
}

function split(o) {
  const b = recorder()
  const triangles = ShapeUtils.triangulateShape(o.p.map(p => new Vector2(...p)), [])
  for (const tri of triangles) stepRoof(b, o, tri.map(i => o.p[i]), 'tile')
  return b
}

function sheetArea(vertices, y) {
  let area = 0
  for (let i = 0; i < vertices.length; i += 3) {
    const [a, b, c] = vertices.slice(i, i + 3)
    if (Math.abs(a[1] - y) > 1e-9) continue
    area += Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) / 2
  }
  return area
}

test('only the surveyed north ends report the low deck', () => {
  expect(lowDeck).toBe(4.32)
  for (const [x, z] of [[188, 30], [188, 43.39], [182.5, 30]])
    expect(northEndHeight(page, x, z), `${x}, ${z}`).toBe(4.32)
  for (const [x, z] of [[188, 43.41], [165, 41], [188, 60]])
    expect(northEndHeight(page, x, z), `${x}, ${z}`).toBeUndefined()
  // Lloyd keeps its low west strip as far as the return in the wall.
  for (const [x, z] of [[217, 36], [217, 43.49], [212, 45], [215.2, 45.4]])
    expect(northEndHeight(lloyd, x, z), `${x}, ${z}`).toBe(4.32)
  for (const [x, z] of [[217, 43.51], [215.4, 45], [226, 40], [220, 60]])
    expect(northEndHeight(lloyd, x, z), `${x}, ${z}`).toBeUndefined()
  expect(northEndHeight({ ...page, code: '055' }, 188, 30)).toBeUndefined()
})

test.each([['053'], ['054']])('%s splits into two decks without a gap', code => {
  const o = drawn[code].o
  const { vertices } = split(o)
  const low = sheetArea(vertices, lowDeck), high = sheetArea(vertices, o.base + o.h)
  expect(low + high).toBeCloseTo(ringArea(o.p), 3)
  expect(low).toBeGreaterThan(190)
  for (const [x, y, z] of vertices)
    if (y === lowDeck) expect(z).toBeLessThan(45.6)
    else expect(z > 43.39 || x < 181.3, `${x}, ${z}`).toBe(true)
})

test('one wall closes each step and faces the low deck', () => {
  for (const [o, north, cut] of [[page, 43.4, null], [lloyd, 43.5, 215.3]]) {
    let east = 0, west = 0
    const walls = recorder()
    northFeatures(walls, o, 'wall', 'trim')
    for (const [a, b, c] of walls.quads) {
      expect(a[1]).toBe(lowDeck)
      expect(c[1]).toBeCloseTo(o.base + o.h, 9)
      // The outward side of a wall quad is to the right of its lower edge.
      const u = b[0] - a[0], v = b[2] - a[2]
      if (Math.abs(v) < 1e-9) {
        expect(a[2]).toBeCloseTo(north, 9)
        expect(u).toBeLessThan(0)
        east -= u
      } else {
        expect(a[0]).toBeCloseTo(cut, 9)
        expect(v).toBeGreaterThan(0)
        west += v
      }
    }
    // Page's runs from its west wall to the Olive Walk side.
    expect(east).toBeCloseTo(o.code === '053' ? 10.69 : 7.57, 1)
    expect(west).toBeCloseTo(o.code === '053' ? 0 : 1.99, 1)
  }
})

test.each([['053'], ['054']])('%s side walls and rims follow the step', code => {
  const o = drawn[code].o
  let lowered = 0
  o.p.forEach((a, i) => {
    const c = o.p[(i + 1) % o.p.length]
    const len = Math.hypot(c[0] - a[0], c[1] - a[1])
    const spans = wallSpans(o, a, c, len)
    expect(spans[0].start).toBeCloseTo(0, 9)
    expect(spans.at(-1).end).toBeCloseTo(len, 9)
    const walls = [], rims = []
    stepWalls(recorder(), o, spans, 4, (...w) => walls.push(w), 'wall')
    stepEaves(o, spans, len, (...r) => rims.push(r), 'trim')
    spans.forEach((s, j) => {
      const top = s.low ? lowDeck - o.base : o.h
      expect(walls[j][1] + walls[j][3]).toBeCloseTo(top, 9)
      expect(rims[j][1]).toBeCloseTo(top - .1, 9)
      // A rim laps past a real corner, never past the step into the low roof.
      const [u, , w] = rims[j]
      expect(u - w / 2).toBeCloseTo(j ? s.start : -.07, 9)
      expect(u + w / 2).toBeCloseTo(j < spans.length - 1 ? s.end : len + .07, 9)
      if (s.low) lowered++
    })
  })
  expect(lowered).toBeGreaterThanOrEqual(3)
})

test('a wall lying on the cut belongs to the building behind it', () => {
  expect(wallSpans(page, [184, 43.4], [190, 43.4], 6).map(s => s.low)).toEqual([true])
  expect(wallSpans(page, [190, 43.4], [184, 43.4], 6).map(s => s.low)).toEqual([false])
})

test.each([['053', 43.4, 176], ['054', 43.5, 210]])(
  '%s tiles stop short of the step', (code, cut, west) => {
    const b = recorder()
    expect(houseRoofs(b, drawn[code].o)).toBe(true)
    const points = b.quads.flatMap(q => q.slice(0, 4)).filter(([x]) => x > west && x < 232)
    expect(points.length).toBeGreaterThan(0)
    for (const [, , z] of points) expect(z).toBeGreaterThan(cut)
  })

test('Page keeps its lower windows but no upper sash or cornice on the low end', () => {
  const o = { ...mapped('053'), base: -.82, h: 6.85 }
  const [a, c] = [o.p.at(-1), o.p[0]]
  const len = Math.hypot(c[0] - a[0], c[1] - a[1])
  const pos = (u, v, s) => [a[0] + (c[0] - a[0]) * u / len + s, o.base + v, a[1] + (c[1] - a[1]) * u / len]
  const boxes = []
  facadeBay(recorder(), o, len, () => {}, (...args) => boxes.push(args), pos, () => .5, () => o.base, 11)
  const z = u => pos(u, 0, 0)[2]
  // The outer frame is the first and widest piece of each North House window.
  const frames = boxes.filter(([, , , , s, d]) => s === .064 && d === .15)
  const upper = frames.filter(([, v]) => v > o.h / 2), lower = frames.filter(([, v]) => v < o.h / 2)
  expect(upper.length).toBeGreaterThan(0)
  expect(lower.length).toBeGreaterThan(upper.length)
  for (const [u, , w] of upper) expect(z(u) - w / 2).toBeGreaterThan(43.4)
  expect(lower.some(([u]) => z(u) < 43)).toBe(true)
  const cornice = boxes.filter(([, v, w]) => v > o.h - .8 && v < o.h - .4 && w > 2)
  expect(cornice.length).toBeGreaterThan(0)
  // The courses lap their ends by a centimetre or so.
  for (const [u, , w] of cornice) expect(z(u) - w / 2).toBeGreaterThan(43.38)
})

// Every drawn triangle, walls, fittings and trim included.
test.each([['053'], ['054']])('%s flight heights follow the drawn roof', code => {
  const { o, top } = drawn[code]
  const [l, t, r, d] = o.bounds
  let low = 0, high = 0
  for (let x = l + .13; x < r; x += .47)
    for (let z = t + .11; z < d; z += .53) {
      if (!inside(o.p, x, z)) continue
      const y = top(x, z), query = roofAt(o, x, z)
      // A camera never rests inside a roof.
      expect(y - query, `${x}, ${z}: ${y} above ${query}`).toBeLessThan(.46)
      // Nor far above one, clear of the thin trim along the walls.
      if (![[.6, 0], [-.6, 0], [0, .6], [0, -.6]].every(([u, v]) => inside(o.p, x + u, z + v))) continue
      expect(query - y, `${x}, ${z}: ${query} over ${y}`).toBeLessThan(.25)
      if (northEndHeight(o, x, z) !== undefined) low++
      else high++
    }
  expect(low).toBeGreaterThan(500)
  expect(high).toBeGreaterThan(1000)
}, 30000)

test('the lip of the high roof stays out of reach from the low deck', () => {
  expect(roofAt(lloyd, 217, 43.48)).toBe(4.32)
  expect(drawn['054'].top(217, 43.48)).toBeLessThan(4.5)
  expect(flying(217, 43.48, 5.8)).toBeFalsy()
  expect(flying(217, 43.48, 5.6)).toBeTruthy()
  expect(roofAt(lloyd, 212, 45)).toBe(4.32)
  expect(drawn['054'].top(212, 45)).toBeCloseTo(4.32, 2)
})

test('a low roof lets a camera settle just above it', () => {
  for (const [x, z] of [[188, 30], [213, 36]]) {
    expect(flying(x, z, 6.4)).toBeFalsy()
    expect(settledAltitude(index, grid.elevation, { x, z, alt: 2 }))
      .toBeCloseTo(6.32 - grid.elevation(x, z), 2)
  }
})

test('the shallow ledge west of Lloyd covers the walk without blocking it', () => {
  expect(drawn['054'].top(212, 46.6)).toBeCloseTo(4.32, 2)
  expect(inside(lloyd.p, 212, 46.6)).toBe(false)
  expect(northLedge(212, 46.6, 3, 5)).toBe(4.32)
  expect(northLedge(212, 46.6, 1, 2.5)).toBeUndefined()
  expect(northLedge(210, 46.6, 3, 5)).toBeUndefined()
  for (const bike of [false, true])
    expect(obstruction(index, dry, grid.elevation, 212, 46.6, undefined, bike)).toBeFalsy()
  expect(flying(212, 46.6, 2.1)).toBeFalsy()
  expect(flying(212, 46.6, 4.2)).toBeTruthy()
  expect(flying(212, 46.6, 6.32)).toBeFalsy()
  const ground = grid.elevation(212, 46.6)
  expect(settledAltitude(index, grid.elevation, { x: 212, z: 46.6, alt: 4.2 - ground }))
    .toBeCloseTo(6.32 - ground, 2)
  expect(index.shelter(212, 46.6, ground)).toBe(4.32)
})

test("no cooler pokes through the ledge on Lloyd's west wall", () => {
  const o = drawn['054'].o
  const [[x, z], [X, Z]] = [o.p[3], o.p[4]]
  const len = Math.hypot(X - x, Z - z), a = (X - x) / len, c = (Z - z) / len
  const pos = (u, v, s) => [x + u * a - c * s, o.base + v, z + u * c + a * s]
  const coolers = []
  facadeBay(recorder(), o, len, () => {}, (u, v, w, h, s, d, color) => {
    if (color === '#dfded7') coolers.push({ at: pos(u, v, s), w, h, d })
  }, pos, () => .5, () => o.base, 3)
  expect(coolers.length).toBeGreaterThan(15)
  const [l, t, r, south] = ledge.rect
  for (const { at: [u, y, v], w, h, d } of coolers)
    expect(u + d / 2 > l && u - d / 2 < r && v + w / 2 > t && v - w / 2 < south &&
      y + h / 2 > ledge.bottom && y - h / 2 < ledge.top, `${u}, ${y}, ${v}`).toBe(false)
})

// The shared room map samples a metre grid, which misses the ledge.
test('the room map gets the ledge as its own thin panel', () => {
  const buildings = ['014', '057', '054'].map(code => {
    const o = structuredClone(mapped(code))
    placeBuilding(o, grid.elevation)
    return o
  })
  const ground = Object.assign((x, z) => grid.elevation(x, z), { terrain: grid.elevation })
  const panels = flightPanels(buildings, ground)
  const at = (x, z, y) =>
    panels.some(([l, r, t, b, lo, hi]) => x >= l && x <= r && z >= t && z <= b && y > lo && y < hi)
  expect(at(212, 46.6, 4.2)).toBe(true)
  expect(at(210.2, 48.4, 4.7)).toBe(true)
  // Open below for walkers and low flights, and clear above.
  expect(at(212, 46.6, 3.9)).toBe(false)
  expect(at(212, 46.6, 4.8)).toBe(false)
})

test('one low enclosure stands on each flat roof', () => {
  for (const [o, x, z] of [[page, 191.66, 30.78], [lloyd, 218.1, 35.94]]) {
    const { top } = drawn[o.code]
    expect(top(x, z)).toBeCloseTo(6.25, 2)
    expect(roofAt(o, x, z)).toBe(6.25)
    expect(roofAt(o, x + 1.5, z)).toBe(4.32)
    expect(flying(x, z, 7.6)).toBeTruthy()
    expect(flying(x, z, 7.72)).toBeFalsy()
    // A sightline just under the lid meets it. One down the open deck passes.
    const across = (v) => obscured(index, { x: x - 6, y: 5.9, z: v }, { x: x + 6, y: 5.9, z: v })
    expect(across(z)).toBe(true)
    expect(across(28)).toBe(false)
  }
})

test('the porch and court doors keep their clear landings', () => {
  for (const [x, z] of [[195.5, 84.4], [176.66, 60.1], [220.938, 86.378]]) {
    const placed = ['053', '054'].map(code => {
      const o = structuredClone(mapped(code))
      placeBuilding(o, grid.elevation)
      return o
    })
    expect(obstruction(buildingIndex(placed), dry, grid.elevation, x, z)).toBeFalsy()
  }
})

test("Lloyd's ledge hides a label beneath it", () => {
  const ray = (from, to) => obscured(index,
    { x: 204, y: from, z: 47 }, { x: 212.7, y: to, z: 47 })
  expect(ray(14, 1.5)).toBe(true)
  expect(ray(3.6, 3.6)).toBe(false)
  expect(ray(4.8, 4.8)).toBe(false)
})
