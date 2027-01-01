import { expect, test } from 'vitest'
import { terraceBeds } from '../src/world/keck/keckEngineering'
import { broadSite } from '../src/world/broad/broadCafe'
import { instituteBeds } from '../src/world/beckman/institute'
import { grid } from './terrainFixture'
import data from '../public/data/campus.json'
import { createContacts } from '../src/gameplay/contacts'
import { entrySurfaces } from '../src/world/grounds/surfaces'
import { lindeCourtGarden, oak } from '../src/world/linde/lindeOak'
import { arrivalBlock, staticBlock, flightBlock, ground, benchSpots } from '../rooms/playfield'

const ready = structuredClone(data)
broadSite(ready)
terraceBeds(ready)
instituteBeds(ready)

test.each([
  [false, data],
  [true, data],
  [false, ready],
  [true, ready],
])('restore the paved walk up to both sides of the court, atlas %s', (atlas, site) => {
  const rectangles = []
  const context = new Proxy(
    {},
    {
      get(target, key) {
        if (key === 'fillRect')
          return (x, z, w, d) => rectangles.push([x, z, x + w, z + d, target.fillStyle])
        return target[key] ?? (() => {})
      },
    },
  )
  entrySurfaces(context, atlas, site)
  const shade = (x, z) =>
    rectangles.findLast(([l, n, r, s]) => x >= l && x <= r && z >= n && z <= s)?.at(-1)
  for (const [x, z] of [
    [-155, 115.3],
    [-155, 120.6],
    [-151, 113.6],
    [-147.5, 118],
  ])
    expect(shade(x, z)).toBe(atlas ? '#fff9e9' : '#e1d1bb')
  expect(shade(-157.7, 115)).not.toBe('#e1d1bb')
})

test('the plinth is just north of the capped bed and a brick well frames the trunk', () => {
  const contacts = createContacts()
  const boxes = []
  lindeCourtGarden(
    { contacts, box: (...v) => boxes.push(v), quad() {}, fine: (fn) => fn() },
    grid.elevation,
  )
  const at = (x, z) =>
    boxes.filter(([u, , v, w, , d]) => Math.abs(x - u) <= w / 2 && Math.abs(z - v) <= d / 2)
  const top = (x, z) => Math.max(...at(x, z).map(([, y, , , h]) => y + h / 2))
  expect(oak.x).toBeCloseTo(-150.75)
  expect(oak.z).toBeCloseTo(118.4)
  expect(top(-152.17, 114.96)).toBeCloseTo(1.7, 1)
  expect(top(-153.44, 119.9)).toBeCloseTo(0.8, 1)
  expect(top(-149.09, 116.1)).toBeCloseTo(0.8, 1)
  expect(at(oak.x, oak.z)).toHaveLength(0)
  expect(at(-155, 119.9)).toHaveLength(0)
  expect(contacts.hits(-152.17, 114.96, 0.22, 0.4, 2)).toBe(true)
  expect(contacts.hits(oak.x, oak.z, 0.22, 0.6, 2)).toBe(true)
  expect(contacts.hits(-155, 117.74, 0.36, 0.39, 2)).toBe(false)
})

test('the walk past the bench is open through the turn in shared rooms', () => {
  expect(benchSpots.some(([x, z]) => Math.hypot(x + 153.86, z - 117.74) < 0.01)).toBe(true)
  for (const [x, z] of [
    [-152.17, 114.96],
    [-153.86, 117.74],
    [-149.75, 116.68],
  ])
    expect(staticBlock(x, z)).toBe(true)
  for (let i = 0; i <= 136; i++) {
    const z = 111.9 + i * 0.087
    for (const bike of [false, true]) expect(arrivalBlock(-155, z, bike), String(z)).toBe(false)
  }
  expect(flightBlock({ x: oak.x, z: oak.z, y: ground(oak.x, oak.z) + 3 })).toBe(true)
  expect(flightBlock({ x: -153.29, z: 116.15, y: ground(-153.29, 116.15) + 3 })).toBe(false)
})

test('the nine pairs of ridges meet the stone at their ends', () => {
  const relief = []
  lindeCourtGarden(
    {
      contacts: createContacts(),
      box() {},
      fine: (fn) => fn(),
      quad(a, b, c, d, color) {
        if (['#d3c5b2', '#e9decc'].includes(color)) relief.push([a, b, c])
      },
    },
    grid.elevation,
  )
  expect(relief.length).toBe(18)
  for (const points of relief) {
    const side = points.find(([x]) => Math.abs(x + 152.17) > 0.03)
    expect(Math.abs(side[0] + 152.17)).toBeLessThan(0.281)
    expect(side[2]).toBeGreaterThan(114.96 + 0.033 - 0.209)
    expect(side[1]).toBeLessThan(1.7)
  }
})
