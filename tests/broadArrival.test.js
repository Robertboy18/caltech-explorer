import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { broadBarrier, broadCafe, broadSite } from '../src/world/broad/broadCafe'
import { createContacts } from '../src/gameplay/contacts'
import { placeBuilding } from '../src/world/kit/foundations'
import { bounds, inside, occupied } from '../src/gameplay/geo'
import { landing } from '../src/wayfinding/landings'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { staticBlock } from '../rooms/playfield.js'

test('the room collision survey blocks Broad Café at the service ledge', () => {
  expect(staticBlock(-140.25, -231.75)).toBe(true)
})

test('raw roof outlines and the modeled café agree at street level under the canopy', () => {
  const raw = data.buildings.filter(b => b.code === '096C').map(b => ({
    ...b, bounds: bounds(b.p), base: 0, top: 6,
  }))
  const { cafe } = plaza()
  // The tour directory can query the raw survey before foundation heights load.
  const unplaced = raw.map(({ base, ...b }) => b)
  for (const [x, z, solid] of [
    [-135.5, -237.75, false], [-135.5, -236.93, false], [-134.02, -234.03, false],
    [-133.67, -232.96, true], [-137, -229, true], [-135.4, -225, true], [-144.7, -223.3, true],
    [-142.4, -225.9, true], [-145.5, -223.3, true],
  ]) {
    expect(!!occupied(raw, x, z, 1.7), 'GIS at ' + [x, z]).toBe(solid)
    expect(!!occupied(unplaced, x, z), 'unplaced at ' + [x, z]).toBe(solid)
    expect(!!occupied([cafe], x, z, cafe.base + 1.7), 'model at ' + [x, z]).toBe(solid)
  }
  expect(occupied(raw, -135.5, -237.75, 4.5)?.code).toBe('096C')
})

function plaza() {
  const site = {
    buildings: data.buildings.filter((o) => o.code === '096C').map((o) => ({ ...o })),
  }
  broadSite(site)
  const [cafe] = site.buildings
  placeBuilding(cafe, grid.elevation)
  const b = new Batch({ contacts: createContacts() })
  const roofs = [], boxes = []
  const quad = b.quad.bind(b), box = b.box.bind(b)
  b.quad = (a, c, d, e, ...rest) => {
    const points = [a, c, d, e]
    if (a[1] > cafe.base + 4 && points.every((p) => p[1] === a[1]))
      roofs.push({ height: a[1] - cafe.base, ring: points.map(([x, , z]) => [x, z]) })
    quad(...points, ...rest)
  }
  b.box = (x, y, z, ...rest) => {
    boxes.push([x, y - cafe.base, z, ...rest])
    box(x, y, z, ...rest)
  }
  broadCafe(b, cafe)
  return { b, cafe, roofs, boxes }
}

test('Broad Café keeps a daylight slot between its raised roof and outer canopy', () => {
  const { b, cafe, roofs } = plaza()
  const above = (x, z) => roofs.filter((r) => inside(r.ring, x, z)).map((r) => r.height)
  // Baseline count for the complete café batch, including its tree well.
  expect(b.count / 3).toBeLessThanOrEqual(8364)
  expect(above(-132.56, -236.2)).toEqual([])
  const terrace = Math.max(...above(-132.56, -241))
  const building = Math.max(...above(-132.56, -231))
  expect(terrace).toBeGreaterThan(4.3)
  expect(building - terrace).toBeGreaterThan(0.75)
  expect(building).toBeLessThanOrEqual(cafe.top - cafe.base)
})

test('the canopy and tie beams stop high probes but leave the mapped landing clear', () => {
  const { b, cafe } = plaza()
  const above = (x, z) => b.contacts.hits(x, z, 0.06, cafe.base + 4.45, cafe.base + 4.6)
  expect(above(-132.56, -241)).toBe(true)
  expect(above(-132.56, -236.2)).toBe(false)
  expect(above(-131.75, -236.7)).toBe(true)
  const [[entry]] = landing(cafe)
  for (const [x, z] of [entry, [-139, -240], [-130.32, -239]]) {
    const h = grid.elevation(x, z)
    expect(b.contacts.hits(x, z, 0.52, h, h + 2.1)).toBe(false)
    expect(broadBarrier(x, z, 0, 0.52)).toBe(false)
    expect(inside(cafe.p, x, z)).toBe(false)
  }
})

test('the east return has a low kick rail and four upper lights above it', () => {
  const { boxes } = plaza()
  const bars = boxes.filter(([x, y, z, w, h]) =>
    x > -130.3 && z < -229.3 && z > -233.2 && h < 0.12 && w > 3.8 && y < 4.3,
  )
  expect(bars).toHaveLength(5)
  expect(Math.min(...bars.map((bar) => bar[1]))).toBeLessThan(0.6)
})

test('the paired north doors share a clear transom and their pull bars meet the glass', () => {
  const { boxes } = plaza()
  const entrance = boxes.filter(([x, , z]) => x > -135 && x < -132 && Math.abs(z + 233.25) < 0.5)
  const posts = entrance.filter(([, , , w, h]) => w < 0.1 && h > 3.5)
  expect(posts).toHaveLength(2)
  const feet = entrance.filter(([, y, , w, h, d]) =>
    y > 1 && y < 1.6 && w < 0.05 && h < 0.05 && d > 0.06,
  )
  expect(feet).toHaveLength(4)
})

test('the outdoor service ledge has a collision below the counter, not above it', () => {
  const { b, cafe, boxes } = plaza()
  const [x, , z, w, , d, , angle] = boxes.find(([,y,,w]) => Math.abs(y-1.05)<.001 && w === 5.35)
  const u=x+Math.sin(angle)*d*.46, v=z+Math.cos(angle)*d*.46
  expect(inside(cafe.p,u,v)).toBe(false)
  expect(b.contacts.hits(u,v,.10,cafe.base+.1,cafe.base+1.5)).toBe(true)
  expect(b.contacts.hits(u,v,.10,cafe.base+1.2,cafe.base+2.1)).toBe(false)
})
