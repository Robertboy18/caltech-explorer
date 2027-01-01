import { describe, expect, test } from 'vitest'
import { DataUtils } from 'three'
import { isBulb, neutralWash } from '../src/engine/lighting'
import { Batch } from '../src/engine/build'
import { packBatch } from '../src/engine/packedGeometry'
import { finishTable } from '../src/materials/finishTable'
import { createContacts } from '../src/gameplay/contacts'
import { barnBase, barnPoint } from '../src/world/athletics/barnPlan'
import { trackBarn } from '../src/world/athletics/trackBarn'
import { officeCourt } from '../src/world/city/officeCourt'
import { grid } from './terrainFixture'

describe('fixtures which were left dark', () => {
  test.each([
    ['#ecd2a0', 'Dabney court sconces'],
    ['#eac795', 'Dabney north sconces'],
    ['#e8dfc6', 'Wilson median lamp'],
    ['#ead7ae', 'Chen lane lamps'],
    ['#ead9a6', 'olive lab bollards'],
    ['#eedba7', 'hill house porch lamps'],
  ])('%s, the %s, lights at night', (color) => expect(isBulb(color)).toBe(true))
})

test('the track shed wash stays inside, off its roof and outer walls', () => {
  const batch = new Batch({ contacts: createContacts() }, [])
  trackBarn(batch)
  const table = finishTable()
  const g = packBatch(batch, table)
  const values = table.texture().image.data
  const { position, finish } = g.attributes
  const [x0, z0] = barnPoint(0, 0), [x1, z1] = barnPoint(1, 0)
  const c = x1 - x0, s = z0 - z1
  const wash = neutralWash(0.14)
  let inside = 0, outer = 0, roof = 0
  for (let i = 0; i < position.count; i += 3) {
    const mean = (get) => (get(i) + get(i + 1) + get(i + 2)) / 3
    const x = mean((k) => position.getX(k)) - x0, z = mean((k) => position.getZ(k)) - z0
    const u = x * c - z * s, v = x * s + z * c
    const y = mean((k) => position.getY(k)) - barnBase
    const value = DataUtils.fromHalfFloat(values[4 * finish.getX(i) + 3])
    const washed = Math.abs(value - wash) < 0.01
    // Wall and roof middles divide what faces in from what faces out.
    const within = Math.abs(u) < 9.02 && Math.abs(v) < 5.01 && y < 3.846 - 0.028 * Math.abs(v)
    if (washed) expect(within, [u, y, v].join()).toBe(true)
    if (washed) inside++
    if (!within && Math.abs(v) > 5.05 && y > 0.5 && y < 3.5) outer++
    if (y > 3.82 && Math.abs(v) > 1) roof++
  }
  expect(inside).toBeGreaterThan(500)
  expect(outer).toBeGreaterThan(100)
  expect(roof).toBeGreaterThan(2)
})

test('each lit South Lake canopy has an unlit top just above it', () => {
  const batch = new Batch()
  const quads = [], washes = []
  const quad = batch.quad.bind(batch), uplight = batch.uplight.bind(batch)
  batch.quad = (...args) => {
    quads.push({ start: batch.count, points: args.slice(0, 4) })
    quad(...args)
  }
  batch.uplight = (start, intensity) => {
    washes.push([start, batch.count])
    uplight(start, intensity)
  }
  officeCourt(batch, grid.elevation, finishTable()).geometry.dispose()
  const isLit = (q) => washes.some(([a, b]) => q.start >= a && q.start < b)
  const lit = quads.filter(isLit)
  expect(lit).toHaveLength(24)
  for (const canopy of lit) {
    const top = quads.find((other) => !isLit(other) && other.points.every((p, i) => {
      const under = canopy.points[i]
      const rise = p[1] - under[1]
      return p[0] === under[0] && p[2] === under[2] && rise > 0.2 && rise < 0.4
    }))
    expect(top).toBeDefined()
  }
})
