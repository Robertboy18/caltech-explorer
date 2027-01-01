import { Scene } from 'three'
import { Batch, structure } from '../src/engine/build'
import { buildingIndex } from '../src/gameplay/geo'
import { createContacts } from '../src/gameplay/contacts'
import { obstruction } from '../src/gameplay/navigation'
import { canRide } from '../src/gameplay/motion'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { waterEdges } from '../src/gameplay/water'
import { grid, survey } from './terrainFixture'
import { data, visits } from './visitFixture'
import { expect, test } from 'vitest'
import { clearance } from '../src/wayfinding/journey'
import { flightPath } from '../src/wayfinding/flight'
import { arrivalBlock } from '../rooms/playfield'
import { approaches } from '../src/wayfinding/approaches'

// Most approaches use a quarter-metre grid.
const gridStep = 0.25
const headings = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }

// The views offered in turn for one visit that look the given way.
function looking(code, toward) {
  const visit = visits.find((v) => v.code === code)
  expect(visit, `visit ${code}`).toBeDefined()
  const [dx, dz] = headings[toward]
  return approaches(visit).filter(
    ({ entry, face }) => entry && Math.sin(face) * dx - Math.cos(face) * dz > 0.99,
  )
}

// Walking straight ahead reaches the door only if the landing shares its
// centreline: z for a door seen looking east or west, x for north or south.
test.each([
  ['015', 'west', -385.02],
  ['006', 'west', 229.415],
  ['006', 'east', 238.24],
  ['034', 'south', -66.79],
  ['033E', 'south', -55.63],
  ['033W', 'south', -97.66],
  ['038', 'west', 138.6],
  ['038', 'south', 6.04],
  ['090', 'south', 324.18],
])(
  'a view of #%s looking %s lines up with its door',
  (code, toward, centre, tolerance = gridStep) => {
    const across = headings[toward][0] ? 1 : 0
    const misses = looking(code, toward).map(({ position }) => Math.abs(position[across] - centre))

    expect(misses, 'views facing this way').not.toHaveLength(0)
    expect(Math.min(...misses)).toBeLessThanOrEqual(tolerance)
  },
)

test('the Chester east view stands below the stairs', () => {
  const views = looking('015', 'west')
  expect(views).toHaveLength(1)
  expect(views[0].position[0]).toBeGreaterThan(60.7)
})

test.each([
  ['038', 'west', 28.75],
  ['090', 'south', 324.25],
])('the view of #%s looking %s stands just outside', (code, toward, x) => {
  const views = looking(code, toward)
  expect(views).toHaveLength(1)
  expect(Math.abs(views[0].position[0] - x)).toBeLessThanOrEqual(2 * gridStep)
})

test.each([
  ['099', 164.25, -302],
  ['099', 180.25, -289.75],
  ['001', -116.5, 443],
  ['055', 258.25, 58.5],
])('new trips to #%s from %s,%s bypass the disconnected approach', (code, x, z) => {
  const visit = visits.find((v) => v.code === code)
  const goals = approaches(visit)
  const flight = flightPath(visit, { x, z })
  expect(goals.map((q) => q.position)).not.toContainEqual([x, z])
  expect(flight.goal).toMatchObject({ entry: true })
  expect(goals).toContainEqual(flight.goal)
  expect(flight.metres).toBeGreaterThan(4)
})

test.each(['015', '006', '034', '033E', '033W', '038', '090'])(
  'the shared arrival mask admits residents on foot and on bikes at #%s',
  (code) => {
    const visit = visits.find((v) => v.code === code)
    for (const {
      position: [x, z],
    } of approaches(visit)) {
      expect(arrivalBlock(x, z)).toBe(false)
      expect(arrivalBlock(x, z, true)).toBe(false)
    }
  },
)

test('a rider can turn all the way around without catching a stair or pier', () => {
  const codes = ['006', '015', '033W', '033E', '034', '038', '090']
  const blocks = data.buildings.filter((b) => codes.includes(b.code))
  const at = buildingIndex(blocks),
    wet = waterEdges(data)
  const steps = stepIndex()
  steps.contacts = createContacts()
  for (const b of blocks)
    structure(new Batch(steps, []), b, grid.elevation, new Batch(), new Scene())
  const ground = Object.assign(walkingSurface(survey, grid.elevation, steps), {
    contacts: steps.contacts,
  })
  const hits = (x, z, wheel) => obstruction(at, wet, ground, x, z, undefined, !wheel, wheel)
  const caught = []
  for (const code of codes) {
    const visit = visits.find((v) => v.code === code)
    for (const {
      name,
      position: [x, z],
    } of approaches(visit)) {
      if (code === '015' && name !== 'East entrance') continue
      if (code === '033E' && name !== 'North entrance') continue
      for (let deg = 0; deg < 360; ++deg) {
        if (!canRide(x, z, (deg * Math.PI) / 180, ground, hits)) {
          caught.push([code, name, deg])
          break
        }
      }
    }
  }
  expect(caught).toEqual([])
})

test('the last turn from the Spalding stairs fits the bike after joining a room', () => {
  const at = buildingIndex(data.buildings)
  const wet = waterEdges(data)
  const ground = walkingSurface(survey, grid.elevation, stepIndex())
  const bikeBlocked = (x, z, wheel) =>
    !!obstruction(
      at,
      wet,
      ground,
      x,
      z,
      undefined,
      !wheel,
      wheel,
      undefined,
      undefined,
      undefined,
      true,
    )
  const goal = approaches(visits.find((v) => v.code === '006')).find(
    (g) => g.name === 'East entrance',
  )
  const fit = clearance({ ground, bikeBlocked }, true)
  expect(fit([-156, 232], goal.position, -Math.PI / 2)).toBe(true)
})
