import { expect, test } from 'vitest'
import * as T from 'three'
import data from '../public/data/campus.json'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { tileMesh } from '../src/engine/distance'
import { finishTable } from '../src/materials/finishTable'
import { flemingCannon } from '../src/world/fleming/fleming'
import { inside } from '../src/gameplay/geo'
import { ride, bikeRadius, tyreRadius } from '../src/gameplay/motion'
import { oliveFurniture, olivePlanter, plantOlive } from '../src/world/grounds/oliveWalk'
import { cylinderLOD } from '../src/engine/packedGeometry'
import { entrySurfaces, surfaces } from '../src/world/grounds/surfaces'
import { grid, walk } from './terrainFixture'

const ground = grid.elevation
const contacts = createContacts()
const b = new Batch({ contacts, shrubs: [] }, [])
for (const [kind, p] of data.surfaces)
  if (kind === 'Raised planters' && olivePlanter(p)) plantOlive(b, p)
flemingCannon(b, ground)
oliveFurniture(b, ground)
const hit = (x, z, h, pad = .04) => {
  const y = ground(x, z) + h
  return contacts.hits(x, z, pad, y, y + .08)
}

test('the two low terrace returns frame the Page fork without a wall across the path', () => {
  for (const [x, z] of [[157, 85.41], [171, 85.44], [175.37, 84.52], [178.15, 84.5], [179, 85.52]]) {
    expect(hit(x, z, .1), String([x, z])).toBe(true)
    expect(hit(x, z, .81)).toBe(false)
  }
  for (let z = 82.5; z < 91; z += .1) expect(hit(176.7, z, .1, .83)).toBe(false)
})

test('both phone beacons have a guarded base and stop low flight, clear above the cap', () => {
  for (const [x, z, side] of [[155.55, 90.58, 1], [264.08, 95.28, -1]]) {
    expect(hit(x, z, .14)).toBe(true)
    expect(hit(x, z, 2.51)).toBe(true)
    expect(hit(x, z, 2.88)).toBe(false)
    for (const sign of [-1, 1]) {
      expect(hit(x + sign * .51, z + side * .12, .85)).toBe(true)
      expect(hit(x + sign * .51, z + side * .12, 1.22)).toBe(false)
    }
    expect(hit(x, z + side * .77, .1, .42)).toBe(false)
  }
})

test('distance tiling keeps both lit lenses, dropping lettering and narrow reflective stripes', () => {
  const decor = new Batch({ contacts: createContacts(), shrubs: [] }, [])
  decor.posts = []
  oliveFurniture(decor, ground)
  const scene = new T.Scene(), table = finishTable()
  const lod = cylinderLOD(new T.CylinderGeometry(1, 1, 1, 24))
  tileMesh(scene, decor.mesh(table), 86, decor.posts, lod)
  const palette = table.texture().image.data
  for (const [x, z] of [[155.55, 90.58], [264.08, 95.28]]) {
    const base = ground(x, z)
    for (const near of [true, false]) {
      let blue = 0, lettering = 0, bands = 0
      for (const m of scene.children) {
        m.userData.range?.(new T.Vector3(x, near ? 1 : 900, z), false, false, 1)
        const { index, attributes: { position, finish }, drawRange: range } = m.geometry
        const end = Math.min(index.count, range.start + range.count)
        for (let i = range.start; i < end; i++) {
          const j = index.getX(i)
          const dx = Math.abs(position.getX(j) - x)
          if (dx > .65 || Math.abs(position.getZ(j) - z) > .23) continue
          const h = position.getY(j) - base
          const value = k => T.DataUtils.fromHalfFloat(palette[4 * finish.getX(j) + k])
          if (h > 2.3 && value(2) > value(0) * 3 && value(3) < -1) blue++
          if (h > 1.49 && h < 2.3 && value(0) > .68) lettering++
          if (dx > .4 && h > .9 && h < 1.05 && value(0) > .65) bands++
        }
      }
      expect(blue).toBeGreaterThanOrEqual(24)
      expect(near ? lettering > 100 : lettering === 0).toBe(true)
      expect(bands > 0).toBe(near)
    }
  }
})

test('the outer lanterns stand by the first buff planter and east of the Ricketts crossing', () => {
  expect(hit(160.82, 94.87, 3.43)).toBe(true)
  expect(hit(274.33, 94.81, 3.43)).toBe(true)
  expect(hit(168.18, 95.66, .3)).toBe(false)
  expect(hit(265.51, 96.29, .3)).toBe(false)
})

test('bikes travel both ways through the walk and its four mapped junctions', () => {
  const blocked = (x, z, wheel) =>
    contacts.hits(x, z, wheel ? tyreRadius : bikeRadius, walk(x, z), walk(x, z) + (wheel ? .74 : 2.1))
  for (const [path, start, end] of [[62, 3, 5], [66, 0, 4], [82, 0, 1], [386, 7, 8], [590, 0, 1]]) {
    const line = data.paths[path][0].slice(start, end + 1)
    for (const points of [line, [...line].reverse()]) {
      const [[x, z], [u, v]] = points
      const p = { x, z, yaw: Math.atan2(u - x, z - v) }
      for (const [a, c] of points.slice(1)) {
        const angle = Math.atan2(a - p.x, p.z - c) - p.yaw
        expect(ride(p, Math.atan2(Math.sin(angle), Math.cos(angle)), 0, walk, blocked)).toBe(true)
        expect(ride(p, 0, Math.hypot(a - p.x, c - p.z), walk, blocked)).toBe(true)
        expect(p.x).toBeCloseTo(a)
        expect(p.z).toBeCloseTo(c)
      }
    }
  }
})

test.each([false, true])('lawns flank the brick spine and spare the junctions (atlas %s)', atlas => {
  let ring
  const lawns = []
  const c = new Proxy({
    beginPath() { ring = [] },
    moveTo(x, z) { ring.push([x, z]) },
    lineTo(x, z) { ring.push([x, z]) },
    fill() { if (this.fillStyle === '#83a755') lawns.push(ring) },
  }, { get(target, k) { return target[k] ?? (() => {}) } })
  if (atlas) surfaces(c, data, true)
  else entrySurfaces(c)
  const lawn = (x, z) => lawns.some(p => inside(p, x, z))
  for (const [x, z] of [[156, 89.6], [171, 87], [166, 98], [183, 96], [173.3,101], [176.95,102.45]])
    expect(lawn(x, z), String([x, z])).toBe(true)
  for (const [x, z] of [[155, 99], [176.7, 87], [177, 95], [172.7,107], [186, 89], [198, 96]])
    expect(lawn(x, z), String([x, z])).toBe(false)
  for (let x = 148; x < 197; x += .2)
    for (const z of [91.35, 92.6, 93.7]) expect(lawn(x, z)).toBe(false)
})
