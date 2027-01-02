import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { labEdges, northHeight, northRoof } from '../src/world/north/northRoofs'
import { quantumLab } from '../src/world/quantum/quantumLab'
import { grid } from './terrainFixture'

// LA B23 and the orthophoto put the opaque rear wall at z -358.86 ±.2.
const rear = -358.86
const front = -337.22
const datum = grid.elevation(248.52, -343)

function build() {
  const boxes = []
  quantumLab(
    {
      shape() {},
      box(x, y, z, w, h, d) {
        boxes.push({ x, y, z, w, h, d })
      },
    },
    () => datum,
  )
  return boxes
}

const above = (boxes, x, z) =>
  boxes.filter((o) => Math.abs(x - o.x) <= o.w / 2 && Math.abs(z - o.z) <= o.d / 2)
const topAt = (boxes, x, z) => Math.max(...above(boxes, x, z).map((o) => o.y + o.h / 2))

function placed() {
  const o = structuredClone(data.buildings.find((item) => item.code === '143'))
  placeBuilding(o, grid.elevation)
  return o
}

test('AWS is 21.64 m deep from the rear wall to the unchanged front', () => {
  const walls = above(build(), 267, -350).filter((o) => o.h > 1 && o.d > 10)
  expect(Math.min(...walls.map((o) => o.z - o.d / 2))).toBeCloseTo(rear, 2)
  const south = above(build(), 267, -340).filter((o) => o.h > 1 && o.d > 5)
  expect(Math.max(...south.map((o) => o.z + o.d / 2))).toBeCloseTo(front, 2)
})

test('no AWS masonry, cap or flashing remains north of the rear wall', () => {
  // The planting strip stands west of the wall, so only the building is checked.
  const building = build().filter((o) => o.x >= 244.3)
  expect(Math.min(...building.map((o) => o.z - o.d / 2))).toBeGreaterThanOrEqual(rear - 0.041)
})

test('the north coping sits slightly inside the rear wall', () => {
  const boxes = build()
  expect(topAt(boxes, 267, -358.67)).toBeCloseTo(14.75, 2)
  expect(topAt(boxes, 267, -358.4)).toBeCloseTo(13.5, 2)
  for (const x of [244.5, 290]) expect(topAt(boxes, x, -358.6)).toBeCloseTo(14.75, 2)
  // The other parapets still meet it without a slit.
  for (const edge of [labEdges[1], labEdges[5]]) expect(edge[2]).toBe(labEdges[0][3])
})

test('the AWS roof plan ends at the rear wall', () => {
  const o = {
    code: '143',
    bounds: [244.4, rear, 290.23, -330.91],
    p: [
      [244.4, rear],
      [290.23, rear],
      [290.23, -330.91],
      [244.4, -330.91],
    ],
  }
  const plan = northRoof(o, () => datum)
  expect(plan.limits[1]).toBeCloseTo(rear - 0.04, 2)
  expect(northHeight(plan, 267, -359.2)).toBeUndefined()
  expect(northHeight(plan, 267, -358.67)).toBeCloseTo(14.75, 2)
  expect(northHeight(plan, 267, -356.9)).toBeCloseTo(16.79, 2)
})

test('the footprint stops at the rear wall and keeps its other corners', () => {
  const o = placed()
  const mapped = data.buildings.find((item) => item.code === '143').p
  expect(o.bounds[1]).toBeCloseTo(rear, 2)
  expect(o.p).toHaveLength(mapped.length)
  // Both rear corners meet the mass, so no sliver of the old wall is left.
  expect(o.p.filter(([, z]) => z < -350)).toEqual([
    [290.11, rear],
    [244.4, rear],
  ])
})

test('the walker and the camera can use the ground behind AWS', () => {
  const at = buildingIndex([placed()])
  for (const x of [255, 270, 285]) {
    expect(at(x, -359.5)).toBeUndefined()
    expect(at(x, -359.5, 10)).toBeUndefined()
    expect(at(x, -358.4)?.code).toBe('143')
  }
})
