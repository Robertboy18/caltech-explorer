import { expect, test } from 'vitest'
import * as T from 'three'
import { carts, parkingSpots } from '../src/carts'
import data from '../public/data/campus.json'
import { obstruction } from '../src/navigation'
import { placeBuilding } from '../src/foundations'
import { buildingIndex } from '../src/geo'
import { waterEdges } from '../src/water'
import { walk } from './terrainFixture'

test('parked carts have clear footprints, driving lanes and exits', () => {
  const scene = new T.Scene()
  const at = buildingIndex(
    data.buildings.map((b) => {
      const o = structuredClone(b)
      placeBuilding(o, walk)
      return o
    }),
  )
  const wet = waterEdges(data)
  const fleet = carts(scene, walk, (x, z, bike) =>
    obstruction(at, wet, walk, x, z, undefined, bike),
  )
  const bad = []
  for (const [x, z, yaw] of parkingSpots) {
    const p = { x, z }
    expect(fleet.parked(x, z)).toBe(true)
    fleet.enter(fleet.nearest(p), p)
    for (let i = 0; i <= 3; i += 0.5)
      if (fleet.blocked(x + i * Math.sin(yaw), z - i * Math.cos(yaw), yaw)) {
        bad.push([x, z, i])
        break
      }
    fleet.leave(p)
    expect(fleet.parked(p.x, p.z)).toBe(false)
  }
  expect(bad).toEqual([])
})
