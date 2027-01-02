import { test, expect } from 'vitest'
import * as T from 'three'
import { Batch } from '../src/engine/build'
import { district } from '../src/engine/distance'
import { landmark, facade } from '../src/world/kit/campus'
import { arrays, roofDetails } from '../src/world/kit/roofDetails'
import { solar } from '../src/world/grounds/commons'
import { finishTable } from '../src/materials/finishTable'

// Lines narrower than a pixel sparkle as the camera moves. They belong to
// the close-range geometry only.
// Build the way the campus does: trim ranges travel with the finish table.
const table = finishTable()
function views(batch) {
  const block = district(batch.mesh(table))
  block.userData.range(new T.Vector3(0, 0, 0).copy(block.geometry.boundingBox.min), true, false, 'low')
  const near = block.geometry
  block.userData.range(new T.Vector3(0, 0, 5000), true, false, 'low')
  return { near, far: block.geometry }
}

// Vertices of a colour, after any index of the chosen distance level.
function painted(geometry, hex, shade = 1) {
  const want = new Batch()
  want.vertex(0, 0, 0, hex, shade)
  const finish = geometry.attributes.finish
  const palette = table.texture().image.data
  const index = geometry.index?.array
  let found = 0
  for (let i = 0; i < (index?.length ?? finish.count); i++) {
    const k = index ? index[i] : i
    const entry = 4 * finish.getX(k)
    const off = Math.max(
      ...[0, 1, 2].map((j) =>
        Math.abs(T.DataUtils.fromHalfFloat(palette[entry + j]) - want.c[j])),
    )
    if (off < 0.006) found++
  }
  return found
}

test('fine detail is drawn close by and dropped whole at distance', () => {
  const b = new Batch()
  b.box(0, 0, 0, 10, 10, 10, '#dd0000')
  b.fine(() => {
    b.box(0, 0, 6, 0.04, 0.06, 23, '#00dd00')
    b.box(0, 8, 0, 0.1, 0.1, 0.1, '#00dd00')
  })
  b.box(30, 0, 0, 0.1, 0.1, 0.1, '#0000dd')
  b.box(40, 0, 0, 10, 10, 10, '#dd0000')
  const { near, far } = views(b)
  expect(painted(near, '#00dd00')).toBe(72)
  expect(painted(far, '#00dd00')).toBe(0)
  expect(painted(far, '#dd0000')).toBe(72)
  expect(painted(far, '#0000dd')).toBe(0)
})

test('the distant auditorium drops its recessed joints and roof ribs', () => {
  const b = new Batch()
  landmark(b, { code: '091', base: 0 })
  const { near, far } = views(b)
  const ivory = '#fff7e9'
  expect(painted(near, ivory, 0.62)).toBeGreaterThan(1000)
  expect(painted(far, ivory, 0.62)).toBe(0)
  expect(painted(near, '#dedaca')).toBeGreaterThan(1000)
  expect(painted(far, '#dedaca')).toBe(0)
  // The wall itself must remain.
  expect(painted(far, ivory)).toBeGreaterThan(1000)
})

test('distant solar banks keep blue modules without pale frame lines', () => {
  const [code] = Object.keys(arrays)
  const all = [[-2000, -2000], [2000, -2000], [2000, 2000], [-2000, 2000]]
  const b = new Batch()
  roofDetails(b, { code, p: all, holes: [], base: 0, h: 10 })
  const { near, far } = views(b)
  expect(painted(near, '#a7b3b7')).toBeGreaterThan(0)
  expect(painted(far, '#a7b3b7')).toBe(0)
  expect(painted(far, '#344859')).toBeGreaterThan(0)
  expect(painted(far, '#3b5060')).toBeGreaterThan(0)
})

test('distant rooftop arrays on the commons drop their pale rails too', () => {
  const b = new Batch()
  solar(b, facade(b, 0, 0, 0, 0), 17, 10, 5)
  const { near, far } = views(b)
  expect(painted(near, '#adb1b3')).toBeGreaterThan(0)
  expect(painted(far, '#adb1b3')).toBe(0)
  expect(painted(far, '#293944')).toBeGreaterThan(0)
})

// With the joints gone the backing shows through their gaps, so after dark it
// has to carry the same floodlight as the panels around it.
test('the surface behind the auditorium joints is floodlit like its panels', () => {
  const b = new Batch()
  landmark(b, { code: '091', base: 0 })
  const { far } = views(b)
  const { position, finish } = far.attributes
  const palette = table.texture().image.data
  // Average floodlight on wall vertices at one radius, level with the lamps.
  const light = (from, to) => {
    const values = []
    for (const k of far.index.array) {
      const r = Math.hypot(position.getX(k) + 22, position.getZ(k) + 165.6)
      const y = position.getY(k)
      if (r > from && r < to && y > 3.4 && y < 4.9)
        values.push(T.DataUtils.fromHalfFloat(palette[4 * finish.getX(k) + 3]))
    }
    return values.reduce((sum, v) => sum + v, 0) / values.length
  }
  const panels = light(17.985, 18.005)
  expect(panels).toBeGreaterThan(0.1)
  expect(light(17.915, 17.925)).toBeCloseTo(panels, 1)
})

// Seen from the ground it is the edge of a roof array that shows.
test('close by, a solar bank keeps its pale north and south edges', () => {
  const [code] = Object.keys(arrays)
  const all = [[-2000, -2000], [2000, -2000], [2000, 2000], [-2000, 2000]]
  const b = new Batch()
  roofDetails(b, { code, p: all, holes: [], base: 0, h: 10 })
  const { near } = views(b)
  const { position, finish } = near.attributes
  const palette = table.texture().image.data
  const pale = new Batch()
  pale.vertex(0, 0, 0, '#a7b3b7')
  let upright = 0
  const corner = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  for (let i = 0; i < near.index.count; i += 3) {
    const ids = [0, 1, 2].map((j) => near.index.getX(i + j))
    const entry = 4 * finish.getX(ids[0])
    if (Math.abs(T.DataUtils.fromHalfFloat(palette[entry]) - pale.c[0]) > 0.006) continue
    ids.forEach((k, j) => corner[j].fromBufferAttribute(position, k))
    const normal = corner[1].clone().sub(corner[0]).cross(corner[2].clone().sub(corner[0])).normalize()
    if (Math.abs(normal.z) > 0.9) upright++
  }
  expect(upright).toBeGreaterThan(0)
})
