import { expect, test } from 'vitest'
import * as T from 'three'
import { Batch } from '../src/engine/build'
import { gardenTree } from '../src/world/athenaeum/athenaeumPlants'
import { athenaeum, onServiceRoof } from '../src/world/athenaeum/east'
import { soil } from '../src/materials/detail'
import { scatterTrees } from '../src/world/grounds/treeInfill'
import { pointed } from '../src/world/athenaeum/athenaeumShapes'
import { createContacts } from '../src/gameplay/contacts'
import { bounds, occupied } from '../src/gameplay/geo'
import { lightMap } from '../src/engine/lighting'
import { lightTexel } from './lightTexel'
import { athenaeumWalk } from '../src/world/grounds/surfaces'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'

const club = data.buildings.find((o) => o.code === '061')
const base = grid.elevation(321, 121)
const contacts = createContacts(), fixtures = [], treads = []
const b = new Batch({ add: (...tread) => treads.push(tread), shrubs: [], blooms: [], contacts }, fixtures)
athenaeum(b, { ...club, base }, grid.elevation)

const geometry = new T.BufferGeometry()
geometry.setAttribute('position', new T.BufferAttribute(b.p.slice(0, b.count * 3), 3))
const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
const ray = new T.Raycaster()
const tone = new T.Color()

// The canopy grids cast thousands of rays over the same non-indexed batch.
// Bound contiguous runs without renumbering vertices used for the colour checks.
const parts = []
const position = geometry.attributes.position
const stride = 128 * 3
for (let first = 0; first < position.count; first += stride) {
  const end = Math.min(first + stride, position.count)
  const part = new T.BufferGeometry().setAttribute('position', position)
  part.setDrawRange(first, end - first)
  part.boundingBox = new T.Box3().setFromArray(position.array.subarray(first * 3, end * 3)).expandByScalar(1e-6)
  part.boundingSphere = part.boundingBox.getBoundingSphere(new T.Sphere())
  parts.push(new T.Mesh(part, mesh.material))
}

test('accelerated club sight lines retain every original ray hit in order', () => {
  const hits = (objects) => ray.intersectObjects(objects, false).map(h => [h.face.a, h.distance])
  for (const [x, h, z, dx, dy, dz] of [
    [285, 1.64, 96, 1, 0, 0], [285, 4.2, 87.4, 1, 0, .13],
    [301, 23, 84, 0, -1, 0], [311, 23, 85, 0, -1, 0], [299, 4, 95, .4, -.12, -.8],
    [321, 2, 135, 0, 0, -1], [315, 25, 135, 0, 0, -1],
  ]) {
    ray.set(new T.Vector3(x, base + h, z), new T.Vector3(dx, dy, dz).normalize())
    expect(hits(parts)).toEqual(hits([mesh]))
  }
})

// First surface along a sight line. Heights are metres above the building base.
function look([x, h, z], direction) {
  ray.set(new T.Vector3(x, base + h, z), new T.Vector3(...direction).normalize())
  const [hit] = ray.intersectObjects(parts, false)
  if (!hit) return {}
  const i = hit.face.a * 3
  const color = '#' + tone.setRGB(b.c[i], b.c[i + 1], b.c[i + 2]).getHexString()
  return { x: hit.point.x, y: hit.point.y - base, z: hit.point.z, color }
}
const fromWest = (h, z) => look([285, h, z], [1, 0, 0])
const fromSouth = (x, h, z = 135) => look([x, h, z], [0, 0, -1])
const leaf = (color) => {
  const { r, g, b } = tone.set(color)
  return g > r * 1.15 && g > b * 1.15
}
const share = (hits, match) => hits.filter(match).length / hits.length
const steps = (from, to, n) =>
  Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1))

const plaster = '#f1e7d1'
const surround = '#c2b7a2'
const hood = '#cfc5b0'
const iron = '#272f2c'
const trim = '#fcf3dc'
const wings = [
  { name: 'north', t: 74.77, d: 87.69, h: 11.33 },
  { name: 'south', t: 103.3, d: 113.41, h: 11.56 },
]

test('both west wings keep the plaster band between the casement and open loggia', () => {
  for (const { t, d, h } of wings) {
    const width = d - t
    for (const u of [0.2, 0.35, 0.5, 0.65])
      // Above the clipped hedge and shrub on the north wing.
      for (const v of [5, 6, 7]) {
        const wall = fromWest(v, t + width * u)
        expect(wall.x).toBeCloseTo(302.34, 1)
        expect(wall.color).toBe(plaster)
      }
    // Between the columns the eye reaches the recessed back wall.
    expect(fromWest(h - 1.4, t + width / 2).x).toBeGreaterThan(304.8)
    for (const k of [1, 2])
      expect(fromWest(h - 1.4, t + (width * k) / 3).x).toBeLessThan(303)
  }
})

test('the lower wing carries a chimney behind its loggia', () => {
  const chimney = fromWest(11.33 + 2.2, 80.2)
  expect(chimney.x).toBeGreaterThan(305)
  expect(chimney.x).toBeLessThan(308)
})

test('upper windows have grey stone surrounds on every face, with hoods on the first floor', () => {
  // [sight line origin, direction, axis that runs along the wall]
  const faces = [
    [(u, v) => fromSouth(327.8 + u, v), 11.56],
    [(u, v) => look([343.41 + u, v, 60], [0, 0, 1]), 11.33],
    [(u, v) => look([365, v, 81.23 + u], [-1, 0, 0]), 11.33],
  ]
  for (const [see, h] of faces) {
    for (const side of [-1, 1]) {
      expect(see(side * 0.83, h - 1.85).color).toBe(surround)
      expect(see(side * 0.83, h - 5.43).color).toBe(surround)
    }
    expect(see(0, h - 5.43 + 0.98 + 0.39).color).toBe(hood)
  }
})

test('the courtyard faces repeat the upper window pattern', () => {
  for (const [from, direction, face, h] of [
    [95, [0, 0, -1], 87.69, 11.33],
    [95, [0, 0, 1], 103.3, 11.56],
  ])
    // Above the courtyard doors, which stand 3.36 m apart from x 309.28.
    for (const x of [309.28, 312.64, 316]) {
      const side = look([x + 0.83, h - 1.85, from], direction)
      expect(side.color).toBe(surround)
      expect(Math.abs(side.z - face)).toBeLessThan(0.25)
    }
})

// The walks are level at -0.67 m in campus heights.
const terrace = -0.67 - base
const ivyShare = (hits) => share(hits, (hit) => leaf(hit.color))

test('the west arcade and steps stand on the surveyed recess, about 6 m back', () => {
  // The mapped outline steps back to x 308.9 between the wings.
  // Seven openings put a gap on the door axis, not a column.
  for (const z of [89.929, 92.157, 94.386, 96.614, 98.843, 101.071])
    expect(fromWest(terrace + 1.5, z).x).toBeCloseTo(309.06, 1)
  for (const x of [303.35, 305, 306.6])
    expect(look([x, 12, 95.5], [0, -1, 0]).y).toBeUndefined()
  expect(look([307.1, 3, 95.5], [0, -1, 0]).y).toBeCloseTo(terrace - 0.6, 2)
  expect(look([308.7, 3, 95.5], [0, -1, 0]).y).toBeCloseTo(terrace, 2)
  // Walkers climb the same five treads and the terrace behind them.
  expect(treads.filter(([,,z])=>z<110)).toHaveLength(6)
  // Two seven-tread flights from the drive share one landing.
  expect(treads.filter(([,,z])=>z>110)).toHaveLength(15)
  expect(treads).toHaveLength(21)
  for (const [x, , , width] of treads) expect(x - width / 2).toBeGreaterThan(306.8)
  expect(Math.max(...treads.map(([x, , , width]) => x + width / 2))).toBeCloseTo(333, 1)
  // The oak leaves moved with the arcade.
  expect(look([310.9 + 0.57, terrace + 1.43, 99], [0, 0, 1]).z).toBeGreaterThan(102.9)
  expect(look([310.9 + 0.57, terrace + 1.43, 99], [0, 0, 1]).color).not.toBe(plaster)
})

test('the north wing return carries the small window, the ivy and an upper window', () => {
  const fromCourt = (x, h) => look([x, h, 96], [0, 0, -1])
  const column = steps(2.6, 7.6, 14).flatMap((v) => steps(305.3, 306.8, 8).map((x) => fromCourt(x, v)))
  expect(ivyShare(column)).toBeGreaterThan(0.75)
  expect(fromCourt(303.8 + 0.5, 3.35).color).toBe(surround)
  for (const side of [-1, 1]) {
    expect(fromCourt(307 + side * 0.83, 11.33 - 1.85).color).toBe(surround)
    expect(look([307 + side * 0.83, 11.56 - 1.85, 94], [0, 0, 1]).color).toBe(surround)
  }
  // The west face of the wing is blank below the loggia, above the hedge.
  for (const v of [5, 6, 7])
    for (const z of [83.85, 86.6, 87.4]) expect(fromWest(v, z).color).toBe(plaster)
})

test('a narrow second ivy column climbs near the south-west corner', () => {
  const column = steps(3, 9, 14).flatMap((v) =>
    steps(302.65, 303.25, 5).map((x) => fromSouth(x, v, 117)))
  expect(ivyShare(column)).toBeGreaterThan(0.75)
  // Plaster shows between the two columns.
  expect(fromSouth(304.4, 4.5, 117).color).toBe(plaster)
})

test('the string course runs at loggia floor level round the wing corners', () => {
  const sights = [
    // South face, north face, then the two returns. x is clear of windows.
    ...[303.8, 310.19].map((x) => [fromSouth(x, 11.56 - 2.95, 117), 113.41]),
    ...[303.8, 310.16].map((x) => [look([x, 11.33 - 2.95, 68], [0, 0, 1]), 74.77]),
    ...[303.8, 310.9].map((x) => [look([x, 11.33 - 2.95, 96], [0, 0, -1]), 87.69]),
    ...[303.8, 310.9].map((x) => [look([x, 11.56 - 2.95, 94], [0, 0, 1]), 103.3]),
  ]
  for (const [hit, wall] of sights) {
    expect(hit.color, `${hit.x}, ${wall}`).toBe(trim)
    expect(Math.abs(hit.z - wall)).toBeLessThan(0.3)
  }
  // Nothing is left of the lower course that stepped at the corners.
  expect(fromSouth(310.19, 11.56 - 3.82, 117).color).toBe(plaster)
})

// Level of the lawn and brick beside the west steps, above the building base.
const lawn = grid.elevation(303, 95) - base
const solid = (x, z) => contacts.hits(x, z, 0.2, base + lawn + 0.2, base + lawn + 1.8)

test('a terracotta jar with a fan palm stands at the foot of the steps', () => {
  const jar = fromWest(lawn + 0.8, 99.2)
  expect(jar.x).toBeCloseTo(304.95, 1)
  expect(jar.color).toBe('#a9603f')
  const crown = steps(-0.9, 0.9, 7).flatMap((u) =>
    steps(-0.9, 0.9, 7).map((v) => look([305.6 + u, 12, 99.2 + v], [0, -1, 0])))
  expect(crown.filter((hit) => hit.color && leaf(hit.color) && hit.y > lawn + 2).length)
    .toBeGreaterThan(12)
  expect(solid(305.6, 99.2)).toBeTruthy()
})

test('a low capped wall, a clipped hedge and a shrub close the north corner', () => {
  const wall = look([304, lawn + 0.5, 96], [0, 0, -1])
  expect(wall.z).toBeCloseTo(88.55, 2)
  expect(wall.color).toBe(plaster)
  expect(look([304, lawn + 0.93, 96], [0, 0, -1]).color).toBe(trim)
  // The window on the return still shows over it.
  expect(look([304.3, 3.35, 96], [0, 0, -1]).z).toBeLessThan(88)
  expect(look([305, lawn + 1.2, 96], [0, 0, -1]).color).toBe(iron)
  for (const z of [77, 82, 85]) {
    const hedge = fromWest(lawn + 1.2, z)
    expect(hedge.x).toBeLessThan(301)
    expect(leaf(hedge.color)).toBe(true)
  }
  // Leaf sprays break up the clipped faces, as on the porch hedges.
  expect(b.steps.shrubs.filter(([x, , z]) => Math.abs(x - 301.25) < 0.5 && z > 76 && z < 85.5)
    .length).toBeGreaterThan(10)
  const shrub = fromWest(lawn + 2.5, 79.8)
  expect(shrub.x).toBeLessThan(302.3)
  expect(leaf(shrub.color)).toBe(true)
  for (const [x, z] of [[304, 88.4], [301.25, 80]]) expect(solid(x, z)).toBeTruthy()
  for (const [x, z] of [[299.8, 88.4], [304, 93], [299.8, 80]]) expect(solid(x, z)).toBeFalsy()
})

test('ivy climbs the south face west of the porch', () => {
  const south = steps(2, 8.6, 14).flatMap((v) =>
    steps(305.8, 306.9, 6).map((x) => fromSouth(x, v, 117)))
  expect(ivyShare(south)).toBeGreaterThan(0.75)
})

test('the door has columns, a lettered entablature, a dated arch, finials and lanterns', () => {
  // Start inside the porch, past the balustrade and the south arch.
  const fromPorch = (x, h) => fromSouth(x, h, 115.3)
  const proud = (hit) => hit.z > 113.6 && hit.color !== plaster
  for (const side of [-1, 1]) {
    for (const v of [2.4, 3.2]) expect(proud(fromPorch(321 + side * 1.62, v))).toBe(true)
    expect(proud(fromPorch(321 + side * 1.75, 5.62))).toBe(true)
    expect(fromPorch(321 + side * 2.3, 3.4).z).toBeGreaterThan(113.8)
    // Wall shows again above the shoulders of the arched tympanum.
    expect(fromPorch(321 + side * 1.2, 6.62).color).toBe(plaster)
  }
  for (const [v, dark] of [[4.83, '#5b4b38'], [5.73, '#5b4b38']]) {
    const band = steps(319.8, 322.2, 97).map((x) => fromPorch(x, v).color)
    const inked = share(band, (color) => color === dark)
    expect(inked).toBeGreaterThan(0.08)
    expect(inked).toBeLessThan(0.6)
  }
  expect(proud(fromPorch(321, 6.3))).toBe(true)
})

test('the porch has lattice panels, a pierced balustrade, a dark ceiling and a lantern', () => {
  for (const side of [-1, 1]) {
    const panel = steps(-0.5, 0.5, 9).flatMap((u) =>
      steps(3.1, 4.4, 11).map((v) => fromSouth(321 + side * 3.25 + u, v, 115.3).color))
    expect(share(panel, (c) => c === '#ece6d8')).toBeGreaterThan(0.45)
    expect(share(panel, (c) => c === '#3b342b')).toBeGreaterThan(0.08)
  }
  const openwork = steps(319, 323, 81).map((x) => fromSouth(x, 1.72, 118).z)
  expect(share(openwork, (z) => z > 115.5)).toBeGreaterThan(0.2)
  expect(share(openwork, (z) => z < 115)).toBeGreaterThan(0.2)
  for (const [x, z] of [[322, 122], [319.9, 124.6], [323.4, 117]]) {
    const up = tone.set(look([x, 3, z], [0, 1, 0]).color)
    expect(up.r + up.g + up.b).toBeLessThan(0.35)
  }
  const lantern = look([319.1, 2, 118.9], [0, 1, 0])
  expect(lantern.y).toBeLessThan(5.3)
})

test('porch arches gain toothed stone rings and round middle columns', () => {
  // The palm stands immediately west of the northern shaft.
  for (const [x, z] of [[315.8, 118.642], [310, 122.158]]) {
    expect(look([x, 2.6, z], [1, 0, 0]).x).toBeLessThan(317)
    expect(look([x, 2.6, z + 0.29], [1, 0, 0]).x ?? Infinity).toBeGreaterThan(320)
  }
  const curve = pointed(1.8, 2.15)
  const teeth = steps(1.5, 22.5, 60).map((i) => {
    const [u, v] = curve(i, 0.22)
    return fromSouth(321 + u, 4.22 + v, 130)
  })
  const carved = share(teeth, (hit) => hit.color !== plaster)
  expect(carved).toBeGreaterThan(0.25)
  expect(carved).toBeLessThan(0.85)
})

// Height of the underside of an arch, straight up from the springing line.
const soffitAbove = (x, z) => look([x, 4.3, z], [0, 1, 0]).y - 4.22

test('one narrow pointed arch stands between broad piers on the south front', () => {
  for (const x of steps(319.35, 322.65, 23))
    expect(fromSouth(x, 3, 128).z ?? -Infinity).toBeLessThan(126)
  for (const x of [...steps(317.3, 319.05, 8), ...steps(322.95, 324.4, 8)]) {
    const pier = fromSouth(x, 3, 128)
    expect(pier.z).toBeCloseTo(127.35, 2)
    expect(pier.color).toBe(plaster)
  }
  const apex = soffitAbove(321, 127)
  expect(apex).toBeGreaterThan(1.8 * 1.15)
  // A pointed arch drops further than a round one halfway to its jambs.
  for (const side of [-0.9, 0.9])
    expect(soffitAbove(321 + side, 127) / apex).toBeLessThan(0.84)
  expect(tone.set(look([321, 6.9, 130], [0, 0, -1]).color).getHexString()).toBe(plaster.slice(1))
})

test('three pointed west arches and two east arches open between the same solid corner piers', () => {
  for (const [from, way, face] of [[316, 1, 316.27], [326, -1, 325.72]]) {
    const see = (z, h = 3) => look([from, h, z], [way, 0, 0])
    for (const z of [...steps(113.6, 115.3, 5), ...steps(125.5, 127.2, 6)])
      expect(see(z).x, `pier ${z}`).toBeCloseTo(face, 1)
    const gaps = way === 1
      ? [...steps(115.65, 118.1, 9), ...steps(119.2, 121.6, 9), ...steps(122.7, 125.15, 9)]
      : [...steps(115.65, 119.85, 9), ...steps(120.95, 125.15, 9)]
    for (const z of gaps)
      expect(Math.abs((see(z).x ?? Infinity) - face), `bay ${z}`).toBeGreaterThan(0.8)
  }
  // Probe halfway from jamb to apex on both the narrow and the broad spans.
  for (const z of [116.883, 120.4, 123.917]) {
    expect(soffitAbove(316.6, z)).toBeGreaterThan(1.65)
    expect(soffitAbove(316.6, z + 0.72) / soffitAbove(316.6, z)).toBeLessThan(0.84)
  }
  for (const z of [117.76, 123.04]) {
    expect(soffitAbove(325.4, z)).toBeGreaterThan(2.35)
    expect(soffitAbove(325.4, z + 1.15) / soffitAbove(325.4, z)).toBeLessThan(0.84)
  }
})

test('a moulding at the springing wraps both south corners', () => {
  const at = 4.22 - 0.07
  for (const hit of [look([314.5, at, 126], [1, 0, 0]), look([327.5, at, 126], [-1, 0, 0])]) {
    expect(Math.abs(hit.x - 321)).toBeGreaterThan(4.76)
    expect(hit.color).toBe(trim)
  }
  for (const x of [317.6, 324.4]) {
    const hit = fromSouth(x, at, 128)
    expect(hit.z).toBeGreaterThan(127.38)
    expect(hit.color).toBe(trim)
  }
})

test('the new porch piers stop walkers and the arches let them through', () => {
  const blocked = (x, z) => contacts.hits(x, z, 0.2, base + 0.2, base + 1.8)
  for (const [x, z] of [[317.7, 127], [324.3, 127], [316.6, 126], [325.4, 126]])
    expect(blocked(x, z), `${x}, ${z}`).toBeTruthy()
  for (const [x, z] of [[321, 127], [319.6, 127], [316.6, 123], [325.4, 118]])
    expect(blocked(x, z), `${x}, ${z}`).toBeFalsy()
})

test('one long iron balcony serves the three tall doors west of the porch', () => {
  for (const x of steps(307.4, 313, 29)) {
    const rail = fromSouth(x, 4.23 + 0.98, 115.5)
    expect(rail.color).toBe(iron)
    expect(rail.z).toBeGreaterThan(114.1)
  }
})

test('a cross gable with a framed window rises behind the porch roof', () => {
  const gable = fromSouth(321, 11.56 + 1.2)
  expect(gable.color).toBe(plaster)
  expect(gable.z).toBeCloseTo(113.93, 1)
  expect(fromSouth(310, 11.56 + 1.2).z).toBeLessThan(113)
  expect(fromSouth(321 + 0.83, 11.56 - 1.35, 116).color).toBe(surround)
})

test('fan palms ring the porch corners and leave the south arch walk clear', () => {
  for (const [x, z] of [[314.4, 117.8], [326.7, 128.4]]) {
    const crown = steps(-1, 1, 11).flatMap((u) =>
      steps(-1, 1, 11).map((v) => look([x + u, 6, z + v], [0, -1, 0])))
    expect(crown.filter((hit) => hit.color && leaf(hit.color) && hit.y > 1.4).length)
      .toBeGreaterThan(12)
  }
  const bs = [{ ...club, base, top: base + 13, bounds: bounds(club.p) }]
  for (const x of [319.6, 321, 322.4])
    for (let z = 140; z >= 118.2; z -= 0.2) {
      expect(occupied(bs, x, z, base + 1)).toBeUndefined()
      expect(contacts.hits(x, z, 0.3, base + 0.2, base + 1.8)).toBeFalsy()
    }
})

test('the south-east palm clumps are filled in below the tall heads', () => {
  const hits = steps(325.4, 328.2, 24).flatMap((x) => steps(1, 2.2, 10).map((h) => fromSouth(x, h)))
  expect(share(hits, (hit) => hit.z > 122 && leaf(hit.color))).toBeGreaterThan(0.55)
})

test('no palm frond reaches through the west arch into the porch', () => {
  for (const h of [2.5, 3, 3.5, 4, 4.5])
    for (const z of steps(115.5, 119.8, 12)) {
      const hit = look([317.6, h, z], [-1, 0, 0])
      if (hit.color && leaf(hit.color)) expect(hit.x).toBeLessThan(316.3)
    }
})

test('the porch parapet leaves the southern west bay and the east side clear', () => {
  const bs = [{ ...club, base, top: base + 13, bounds: bounds(club.p) }]
  expect(occupied(bs, 316.6, 119, base + 1)).toBeDefined()
  for (const [x, z] of [[316.6, 123.5], [325.4, 119], [317.6, 119]])
    expect(occupied(bs, x, z, base + 1)).toBeUndefined()
  expect(look([315.5, 0.7, 119], [1, 0, 0]).x).toBeLessThan(317)
})

test('a red brick walk runs from the lawn to the foot of the moved steps', () => {
  const paint = []
  const context = { fillRect(x, z, w, d) {
    paint.push((u, v) => u >= x && u <= x + w && v >= z && v <= z + d)
  } }
  athenaeumWalk(context)
  for (const [x, z] of [[298.2, 78], [298.2, 95], [300.6, 95], [303.5, 95], [306.6, 89], [298.2, 108]])
    expect(paint.some((has) => has(x, z)), `${x}, ${z}`).toBe(true)
  // The planting bed at the south end of the steps keeps its soil.
  expect(paint.some((has) => has(304, 101.5))).toBe(false)
})

// The painted walk as [x, z, width, depth, colour].
function paintedWalk() {
  const rects = [], context = { fillRect(...rect) { rects.push([...rect, context.fillStyle]) } }
  athenaeumWalk(context)
  return rects
}

test('the running bond covers the whole brick walk and nothing beside it', () => {
  const material = soil(null, null, null, {}, {})
  const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>',
    fragmentShader: '#include <map_fragment>\n#include <fog_fragment>' }
  material.onBeforeCompile(shader)
  const [, rule] = shader.fragmentShader.match(/bool athenaeum=([^;]+);/)
  const laid = new Function('campus', `return ${rule}`)
  const rects = paintedWalk()
  for (const [x, z, w, d] of rects)
    for (const u of [.02, .5, .98])
      for (const v of [.02, .5, .98])
        expect(laid({ x: x + u * w, y: z + v * d }), `${x + u * w}, ${z + v * d}`).toBe(true)
  for (const [x, z] of [[302, 80], [304, 101.5], [304, 86], [307.3, 95], [295.9, 95]])
    expect(laid({ x, y: z }), `${x}, ${z}`).toBe(false)
  // One brick colour throughout, so the bond does not change tone part way.
  expect(new Set(rects.map((rect) => rect[4])).size).toBe(1)
})

test('one background tree would stand on the flat service roofs, and is found', () => {
  const roofed = []
  scatterTrees((x, z) => { if (onServiceRoof(x, z)) roofed.push([x, z]) })
  expect(roofed).toHaveLength(1)
  expect(roofed[0][0]).toBeCloseTo(314.86, 1)
  expect(roofed[0][1]).toBeCloseTo(73.16, 1)
  // The beds and lawn around the blocks keep their trees.
  for (const [x, z] of [[305, 45], [301, 60], [343, 66], [337, 53], [310, 73]])
    expect(onServiceRoof(x, z), `${x}, ${z}`).toBe(false)
})

test('only the two outer wings get the open west end', () => {
  // The central block keeps its wall at x 333 under one plain hip roof,
  // rising 2.43 m over 7.19 m from the eave at x 332.54.
  expect(look([333.1, 9.9, 95.5], [1, 0, 0]).x).toBeCloseTo(349.28, 1)
  for (const x of [333.8, 334.5, 335.5])
    for (const z of [92, 95.5, 99])
      expect(look([x, 20, z], [0, -1, 0]).y).toBeCloseTo(11.32 + (2.43 * (x - 332.54)) / 7.19, 1)
})

test('the cross gable runs down into the porch roof', () => {
  // The porch roof under it stands 7.92 to 8.03 m above the base.
  for (const h of [8.06, 8.2, 8.4, 8.55]) {
    expect(look([310, h, 113.7], [1, 0, 0]).x).toBeCloseTo(317.4, 2)
    expect(look([332, h, 113.7], [-1, 0, 0]).x).toBeCloseTo(324.6, 2)
  }
})

test('the chimney shaft reaches down into the roof', () => {
  // The hip roof rises towards the east, so check both faces of the shaft.
  for (const x of [305.97, 306.4, 306.83]) {
    const roof = look([x, 20, 79.4], [0, -1, 0]).y
    expect(look([x, roof + 0.02, 79.4], [0, 0, 1]).z).toBeCloseTo(79.85, 2)
  }
})

test('the door lanterns hang from their bracket arms without a gap', () => {
  for (const side of [-1, 1]) {
    const x = 321 + side * 2.3
    for (const h of steps(3.7, 3.86, 17))
      expect(Math.abs((look([x - 0.4, h, 113.82], [1, 0, 0]).x ?? Infinity) - x)).toBeLessThan(0.2)
  }
})

test('the small tree has a leafy crown around each stem tip', () => {
  const ground = grid.elevation(312.5, 117) - base
  const green = ['#809248', '#97a65a', '#6b8140']
  const palm = ['#718f3f', '#5d7a34', '#84994c', '#6d7a3a', '#685440']
  for (const [x, z, h] of [[311.8, 117.1, 4.4], [312.95, 116.8, 5], [312.7, 117.45, 3.7]]) {
    // Look from the north and leave out sight lines that a fan palm blocks.
    const hits = steps(-0.35, 0.35, 15)
      .flatMap((u) => steps(-0.3, 0.3, 13).map((v) => look([x + u, ground + h + v, 115], [0, 0, 1])))
      .filter((hit) => !palm.includes(hit.color))
    const covered = share(hits, (hit) => green.includes(hit.color) && Math.abs(hit.z - z) < 1)
    expect(covered).toBeGreaterThan(0.7)
  }
})

test('the new detail stays within the triangle budget', () => {
  // 54,258 triangles before the arcade, porch and garden corrections.
  expect(b.count / 3).toBeLessThanOrEqual(54258 * 1.05)
})

test('the porch lanterns light the floor and landing, not their own fittings', () => {
  for (const compact of [false, true]) {
    const map = lightMap(fixtures, grid.elevation, [b], compact)
    const width = map.userData.window.z
    const scale = width / 2000
    // Highest lit surface recorded within half a metre of a point, above the base.
    const surface = (x, z) => {
      let top = -Infinity
      for (let j = Math.ceil(width / 2 - (z + 0.5) * scale - 0.5); j <= width / 2 - (z - 0.5) * scale - 0.5; j++)
        for (let i = Math.ceil(width / 2 + (x - 0.5) * scale - 0.5); i <= width / 2 + (x + 0.5) * scale - 0.5; i++) {
          if (lightTexel(map, i, j, 0))
            top = Math.max(top, lightTexel(map, i, j, 1) / 5 - 20 - base)
        }
      return top
    }
    // The hanging lantern is over open floor. The wall lanterns are over the landing.
    expect(surface(319.1, 118.9), `hanging, ${width}`).toBeLessThan(0.5)
    for (const x of [318.7, 323.3]) expect(surface(x, 114.3), `wall ${x}, ${width}`).toBeLessThan(2.5)
  }
})

test('the west garden side approach passes below the north return', () => {
  for (const x of [302.62, 303.8, 305.4, 306.52, 308.36, 308.84, 310.9, 311.72]) {
    const y = look([x, 2 - base, 86.6], [0, 1, 0]).y + base
    expect(y).toBeCloseTo(x < 308.48 ? 5.42 : 3.925, 3)
  }
  expect(look([303.8, 3.35, 86.86], [0, 0, -1]).z).toBeCloseTo(85.3985, 3)
  for (const [x, z] of [
    [309.65, 103.155],
    [312.02, 103.155],
  ]) {
    const hit = look([x, 0.86 - base, 101.34], [0, 0, 1])
    expect(hit.z).toBeCloseTo(z, 3)
    expect(hit.color).toBe('#432619')
  }
})

test('the terrace incline and level return meet the first bay', () => {
  for (const z of [85.98, 86.55, 86.96]) {
    for (let i = 0; i <= 56; i++) {
      const x = 299.52 + i * 0.2
      const y = -1.42 + 0.75 * Math.min(1, (x - 299.4) / 9.5)
      expect(look([x, 2 - base, z], [0, -1, 0]).y + base).toBeCloseTo(y, 4)
    }
  }
  for (const z of [87.51, 87.69, 87.71, 88.23])
    expect(look([310.9, 2 - base, z], [0, -1, 0]).y + base).toBeCloseTo(-0.67, 4)
})

test('the flowering tree stays beside the hedge and clear of the existing path', () => {
  const tree = new Batch({ contacts: createContacts(), shrubs: [] }, [])
  gardenTree(tree, grid.elevation)
  const treeBlocks = (x, z) => tree.contacts.hits(x, z, 0.2, base + lawn + 0.2, base + lawn + 1.8)
  expect(treeBlocks(300.38, 82.94)).toBeTruthy()
  for (let z = 78; z < 86; z += 0.15) expect(treeBlocks(298.12, z) || solid(298.12, z)).toBe(false)
  const canopy = new T.BufferGeometry()
  canopy.setAttribute('position', new T.BufferAttribute(tree.p.slice(0, tree.count * 3), 3))
  ray.set(new T.Vector3(299.99, 10, 83.1), new T.Vector3(0, -1, 0))
  const top = ray.intersectObject(new T.Mesh(canopy, mesh.material))[0]?.point.y
  expect(top).toBeGreaterThan(4)
  expect(top).toBeLessThan(6.4)
})

test('the clipped end of the west hedge leaves the full north grip visible', () => {
  const row = b.steps.shrubs.filter(([x, , z]) => x === 301.2 && z > 75 && z < 86)
  expect(row).toHaveLength(13)
  for (const [, , z, , r] of row) expect(z + 0.7 * r).toBeLessThan(85.46)
})

test('leaf sprays cover the hedge cap without reaching the iron on its far side', () => {
  const end = b.steps.shrubs.filter(([x, , z]) => x > 300.7 && x < 301.77 && z > 85 && z < 85.46)
  expect(end.length).toBeGreaterThanOrEqual(6)
  for (const [x, , z, , w] of end) expect(z + 0.72 * w).toBeLessThan(85.475)
  for (const x of [300.87, 301.62])
    for (const y of [0.15, 0.65, 1.18, 1.74]) {
      expect(
        end.some(
          ([u, v, , h, w]) =>
            Math.abs(u - x) < w * 0.56 && v < lawn + base + y && v + h > lawn + base + y,
        ),
      ).toBe(true)
    }
})

test('the outer porch ring has triangular recesses tapering away from the archivolt', () => {
  const curve = pointed(1.8, 2.15)
  const count = offset => steps(1.25, 22.75, 99)
    .map(i => curve(i, offset))
    .filter(([x, y]) => fromSouth(321 + x, 4.22 + y, 130).z > 127.38).length
  const inner = count(.19)
  const outer = count(.285)
  expect(outer).toBeGreaterThan(9)
  expect(inner).toBeGreaterThan(outer * 1.55)
})
