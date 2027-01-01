import { expect, test } from 'vitest'
import { CylinderGeometry, DataUtils, Scene, Vector3 } from 'three'
import data from '../public/data/campus.json'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { tileMesh } from '../src/engine/distance'
import { finishTable } from '../src/materials/finishTable'
import { inside } from '../src/gameplay/geo'
import { bikeRadius, ride, tyreRadius } from '../src/gameplay/motion'
import { cylinderLOD } from '../src/engine/packedGeometry'
import { gardenDetails } from '../src/world/throop/throopGarden'
import { grid, walk } from './terrainFixture'

const contacts = createContacts()
const b = new Batch({ contacts, shrubs: [] }, [])
b.posts = []
gardenDetails(b, grid.elevation)
const x = -6.95, z = 103.61, y = grid.elevation(x, z)

test('the single blue phone stands in the bed beside the Throop steps, clear of both walks', () => {
  const [, bed] = data.surfaces[631]
  for (const a of [-.15, .15]) for (const d of [-.15, .15]) {
    expect(inside(bed, x + a, z + d)).toBe(true)
    expect(Math.abs(grid.elevation(x + a, z + d) - y)).toBeLessThan(.02)
  }
  expect(contacts.hits(x, z, .04, y, y + .09)).toBe(true)
  expect(contacts.hits(x, z, .04, y + 2.5, y + 2.7)).toBe(true)
  expect(contacts.hits(x, z, .04, y + 2.8, y + 3)).toBe(false)
  for (const side of [-1, 1]) {
    expect(contacts.hits(x + side * .51, z, .18, y, y + 1.4)).toBe(false)
    expect(contacts.hits(x, z + side * .51, .18, y, y + 1.4)).toBe(false)
  }
  const blocked = (a, d, wheel) =>
    contacts.hits(a, d, wheel ? tyreRadius : bikeRadius, walk(a, d), walk(a, d) + (wheel ? .74 : 2.1))
  for (const path of [data.paths[59][0], data.paths[61][0].slice(-3)]) {
    for (const points of [path, [...path].reverse()]) {
      const [[a, d], [u, v]] = points
      const p = { x: a, z: d, yaw: Math.atan2(u - a, d - v) }
      for (const [X, Z] of points.slice(1)) {
        const turn = Math.atan2(X - p.x, p.z - Z) - p.yaw
        expect(ride(p, Math.atan2(Math.sin(turn), Math.cos(turn)), 0, walk, blocked)).toBe(true)
        expect(ride(p, 0, Math.hypot(X - p.x, Z - p.z), walk, blocked)).toBe(true)
        expect(p.x).toBeCloseTo(X)
        expect(p.z).toBeCloseTo(Z)
      }
    }
  }
})

test('the beacon stays lit at distance, with lettering and west-facing call button only up close', () => {
  const scene = new Scene(), table = finishTable()
  tileMesh(scene, b.mesh(table), 86, b.posts, cylinderLOD(new CylinderGeometry(1, 1, 1, 24)))
  const palette = table.texture().image.data
  for (const near of [true, false]) {
    let corners = 0, blue = 0, letters = 0, button = 0
    for (const m of scene.children) {
      m.userData.range?.(new Vector3(x, y + (near ? 1.65 : 140), z), true, false, 'performance')
      const { index, drawRange, attributes: { position, finish } } = m.geometry
      const end = Math.min(index.count, drawRange.start + drawRange.count)
      for (let i = drawRange.start; i < end; i++) {
        const j = index.getX(i)
        const dx = position.getX(j) - x, dz = position.getZ(j) - z
        if (Math.abs(dx) > .3 || Math.abs(dz) > .3) continue
        const h = position.getY(j) - y
        const value = k => DataUtils.fromHalfFloat(palette[4 * finish.getX(j) + k])
        corners++
        if (h > 2.3 && value(2) > value(0) * 3 && value(3) < -1) blue++
        if (h > 1.3 && h < 2.3 && value(0) > .68) letters++
        if (h < 1.1 && dx < -.15 && value(0) > value(1) * 4) button++
      }
    }
    expect(blue).toBe(24)
    expect(letters > 0).toBe(near)
    expect(button > 0).toBe(near)
    expect(corners / 3).toBeLessThanOrEqual(near ? 480 : 20)
    expect(corners / 3).toBeGreaterThanOrEqual(20)
  }
})

test('the small lamp at the western return leaves both sloping stair rails clear', () => {
  const [x,z]=[-3.22,103.73], h=grid.elevation(x,z)
  const [,bed]=data.surfaces[631]
  for(let i=0;i<36;i++){
    const a=i*Math.PI/18
    expect(inside(bed,x+.124*Math.sin(a),z+.124*Math.cos(a))).toBe(true)
  }
  expect(contacts.hits(x,z,.04,h+.89,h+1)).toBe(true)
  expect(contacts.hits(x,z,.04,h+1.07,h+1.5)).toBe(false)
  for(let i=0;i<=32;i++)expect(contacts.hits(-4+i/5,102.4,.42,h,h+1)).toBe(false)
})
