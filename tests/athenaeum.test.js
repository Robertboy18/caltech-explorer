import { expect, test } from 'vitest'
import * as T from 'three'
import { Batch } from '../src/build'
import { athenaeum } from '../src/east'
import { createContacts } from '../src/contacts'
import { bounds, occupied } from '../src/geo'
import { lightMap } from '../src/lighting'
import { surfaces } from '../src/surfaces'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'

const club = data.buildings.find((o) => o.code === '061')
const base = grid.elevation(321, 121)
const contacts = createContacts(), fixtures = []
const b = new Batch({ add() {}, shrubs: [], blooms: [], contacts }, fixtures)
athenaeum(b, { ...club, base }, grid.elevation)

const geometry = new T.BufferGeometry()
geometry.setAttribute('position', new T.BufferAttribute(b.p.slice(0, b.count * 3), 3))
const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
const ray = new T.Raycaster()
const tone = new T.Color()

// First surface along a sight line. Heights are metres above the building base.
function look([x, h, z], direction) {
  ray.set(new T.Vector3(x, base + h, z), new T.Vector3(...direction).normalize())
  const [hit] = ray.intersectObject(mesh)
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
const wings = [
  { name: 'north', t: 74.77, d: 87.69, h: 11.33 },
  { name: 'south', t: 103.3, d: 113.41, h: 11.56 },
]

test('both west wing ends are blank plaster below an open loggia on columns', () => {
  for (const { t, d, h } of wings) {
    const width = d - t
    for (const u of [0.2, 0.35, 0.5, 0.65])
      for (const v of [3, 5, 7]) {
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

test('ivy climbs the west corner of the lower wing and the south face west of the porch', () => {
  const corner = steps(2.2, 7.6, 14).flatMap((v) =>
    steps(86.3, 87.45, 6).map((z) => fromWest(v, z)))
  expect(share(corner, (hit) => leaf(hit.color))).toBeGreaterThan(0.75)
  const south = steps(2, 8.6, 14).flatMap((v) =>
    steps(305.8, 306.9, 6).map((x) => fromSouth(x, v, 117)))
  expect(share(south, (hit) => leaf(hit.color))).toBeGreaterThan(0.75)
  // A small framed window sits beside the corner ivy.
  expect(fromWest(3.35, 83.85).color).toBe(surround)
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
  // The middle support of each side arcade is a column, narrower than a pier.
  expect(look([310, 2.6, 120.4], [1, 0, 0]).x).toBeLessThan(317)
  expect(look([310, 2.6, 120.4 + 0.29], [1, 0, 0]).x ?? Infinity).toBeGreaterThan(320)
  const radius = (9.46 - 0.65 - 0.65) / 2
  const teeth = steps(0.2, Math.PI - 0.2, 60).map((a) =>
    fromSouth(321 + (radius + 0.22) * Math.cos(a), 4.21 + (2.45 + 0.22) * Math.sin(a), 130))
  const carved = share(teeth, (hit) => hit.color !== plaster)
  expect(carved).toBeGreaterThan(0.25)
  expect(carved).toBeLessThan(0.85)
})

test('one long iron balcony serves the two tall doors west of the porch', () => {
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
  for (const x of [318.6, 321, 323.4])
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

test('the porch parapet closes only the north bay of the west face', () => {
  const bs = [{ ...club, base, top: base + 13, bounds: bounds(club.p) }]
  expect(occupied(bs, 316.6, 119, base + 1)).toBeDefined()
  for (const [x, z] of [[316.6, 123.5], [325.4, 119], [317.6, 119]])
    expect(occupied(bs, x, z, base + 1)).toBeUndefined()
  expect(look([315.5, 0.7, 119], [1, 0, 0]).x).toBeLessThan(317)
})

test('a red brick walk follows the foot of the west arcade steps', () => {
  const paint = []
  let path = []
  const state = {}
  const context = new Proxy(state, {
    get(target, key) {
      if (key in target) return target[key]
      if (key === 'fillRect')
        return (x, z, w, d) =>
          paint.push({ color: target.fillStyle, has: (u, v) => u >= x && u <= x + w && v >= z && v <= z + d })
      if (key === 'beginPath') return () => (path = [])
      return () => ({ addColorStop() {} })
    },
  })
  surfaces(context, data)
  const colorAt = (x, z) => paint.filter((p) => p.has(x, z)).at(-1)?.color
  for (const [x, z] of [[298.2, 78], [298.2, 95], [300.6, 95], [298.2, 108]])
    expect(colorAt(x, z)).toBe('#b88370')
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
  // 46,372 triangles before this building was detailed.
  expect(b.count / 3).toBeLessThanOrEqual(46372 + 8000)
})

test('the porch lanterns light the floor and landing, not their own fittings', () => {
  for (const compact of [false, true]) {
    const { data, width } = lightMap(fixtures, grid.elevation, [b], compact).image
    const scale = width / 2000
    // Highest lit surface recorded within half a metre of a point, above the base.
    const surface = (x, z) => {
      let top = -Infinity
      for (let j = Math.ceil(width / 2 - (z + 0.5) * scale - 0.5); j <= width / 2 - (z - 0.5) * scale - 0.5; j++)
        for (let i = Math.ceil(width / 2 + (x - 0.5) * scale - 0.5); i <= width / 2 + (x + 0.5) * scale - 0.5; i++) {
          const k = 2 * (j * width + i)
          if (data[k]) top = Math.max(top, data[k + 1] / 5 - 20 - base)
        }
      return top
    }
    // The hanging lantern is over open floor. The wall lanterns are over the landing.
    expect(surface(319.1, 118.9), `hanging, ${width}`).toBeLessThan(0.5)
    for (const x of [318.7, 323.3]) expect(surface(x, 114.3), `wall ${x}, ${width}`).toBeLessThan(2.5)
  }
})
