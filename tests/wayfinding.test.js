import { test, expect, vi } from 'vitest'
import { staticBlock } from '../rooms/playfield'
import { progress, clearance, journey, lengthOf, heading, angle } from '../src/wayfinding/journey'
import { roomPath, indoorTarget, acrossRoom } from '../src/wayfinding/indoors'
import { approaches } from '../src/wayfinding/approaches'
import { mapLabel } from '../src/wayfinding/line'
import { engine } from '../src/wayfinding/engine'
import { stops } from '../src/map/routes'
import { readFileSync } from 'node:fs'
import { compact, sampleGrid, connect } from '../scripts/bake-ways.mjs'
import { expand, network, campus, waypoint, tile, offsets, neighbors } from '../src/wayfinding/grid'
import { planner, travelCost } from '../src/wayfinding/search'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { directory } from '../src/map/directory'
import { waterEdges } from '../src/gameplay/water'
import { placeBuilding } from '../src/world/kit/foundations'
import { grid } from './terrainFixture'
import data from '../public/data/campus.json'
import points from '../public/data/landmarks.json'

test('walk and bike routes go between the Annenberg columns in both directions', () => {
  const links = expand(readFileSync(new URL('../src/wayfinding/links.bin', import.meta.url)))
  for (const bike of [false, true]) {
    const masks = neighbors(links, campus, bike)
    expect(masks[tile(146,-244)] & 1).toBe(0)
    expect(masks[tile(147,-244)] & 16).toBe(0)
    for (const x of [143,155]) {
      expect(masks[tile(x,-245)] & 4).toBe(4)
      expect(masks[tile(x,-244)] & 64).toBe(64)
    }
  }
})

test('compact edge masks preserve literals, long runs and the last byte', () => {
  const values = Uint8Array.from([
    ...new Uint8Array(825).fill(255),
    ...Array.from({ length: 300 }, (_, i) => i % 256),
    0,
    0,
    0,
    5,
  ])
  const encoded = compact(values)
  expect(encoded.length).toBeLessThan(340)
  expect(expand(encoded, values.length)).toEqual(values)
  expect(() => expand(encoded.subarray(0, -1), values.length)).toThrow()
  expect(() => expand(new Uint8Array([255, 17]), 2)).toThrow()
})

test('edges sample the entire segment, separate pedestrians from bikes, and preserve step limits', () => {
  const area = { width: 4, height: 2, x: 0, z: 0 }
  function mask(sample) {
    const rows = new Uint8Array(13 * 5 * 3)
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 13; i++) {
        const [pass, y = 0] = sample(i / 4, j / 4)
        rows.set([pass, y, y >> 8], (13 * j + i) * 3)
      }
    return sampleGrid(rows, area)
  }
  const allowed = mask((x) => [x === 0.25 ? 1 : x === 1.75 ? 0 : 3, x >= 2.75 ? 241 : 0])
  expect(allowed[0] & 17).toBe(1)
  expect(allowed[1] & 17).toBe(0)
  expect(allowed[2] & 17).toBe(0)
  expect(mask((x) => [3, x >= 1 ? 240 : 0])[0] & 17).toBe(17)
  expect(allowed[3] & 17).toBe(0)
})

test('the route uses real links, never wraps a row and does not enter a private island', () => {
  const area = { width: 5, height: 4, x: 0, z: 0 }
  const links = new Uint8Array(20)
  links[0] = 0x44
  links[5] = 0x44
  links[10] = 0x11
  links[11] = 1
  links[12] = 0x11
  links[13] = 0x11
  links[9] = 0x44
  links[2] = 0x11
  connect(links, area, 0)
  const search = planner(links, [], area)
  expect(search([0], [9], false)).toEqual([0, 5, 10, 11, 12, 13, 14, 9])
  expect(search([9], [0], false)).toEqual([9, 14, 13, 12, 11, 10, 5, 0])
  expect(search([0], [9], true)).toBeNull()
  expect(search([0], [9], false, [[10, 11]])).toBeNull()
  expect(search([0], [2], false)).toBeNull()
  expect(search([-1], [19])).toBeNull()
  expect(search([20], [9])).toBeNull()
  expect(search([0], [NaN, 1.2])).toBeNull()
  expect(search([0], [9], false)).toEqual([0, 5, 10, 11, 12, 13, 14, 9])
  expect(tile(5, 0, area)).toBe(-1)
  expect(tile(0, 1, area)).toBe(5)
  expect(waypoint(4, area)).toEqual([4, 0])
})

test('an aligned cycle path and a short path across stairs carry different costs', () => {
  const area = { width: 9, height: 20, x: 0, z: 0 }
  const paths = [
    [
      [
        [0, 0],
        [8, 0],
      ],
      2,
      'cycleway',
    ],
    [
      [
        [0, 10],
        [8, 10],
      ],
      2,
      'steps',
    ],
  ]
  const bike = travelCost(paths, area, true),
    foot = travelCost(paths, area, false)
  expect(bike[4]).toBeLessThan(bike[94])
  expect(bike[94]).toBeGreaterThan(foot[94])
  expect(foot[94]).toBeLessThan(foot[49])
})

test('the packed campus connects the directory, avoiding the isolated private terrace', () => {
  const buildings = data.buildings.map((b) => ({ ...b }))
  for (const b of buildings) placeBuilding(b, grid.elevation)
  const list = directory(points, buildings, waterEdges(data))
  const bytes = readFileSync(new URL('../src/wayfinding/links.bin', import.meta.url))
  const links = expand(bytes, campus.width * campus.height)
  const find = planner(links, alignPaths(data.paths))
  const start = tile(-11, 103)
  for (const bike of [false, true]) {
    const destinations = list.map((o) => network(links, o.walk, bike, 2))
    expect(list.filter((_, i) => !destinations[i].length).map((o) => o.short)).toEqual([
      'Study tables',
    ])
    for (const i of [0, 1, 10, 22, 24, 35, 38, 46]) {
      const line = find([start], destinations[i], bike)
      expect(line?.[0], list[i].short).toBe(start)
      expect(destinations[i]).toContain(line.at(-1))
    }
  }
})

test('searches outside the survey and stale worker replies cannot leave a pending route', async () => {
  const data = readFileSync(new URL('../src/wayfinding/links.bin', import.meta.url))
  for (const point of [
    [Infinity, 0],
    [0, NaN],
    [1e99, 0],
  ])
    expect(network([], point, false)).toEqual([])
  const worker = { postMessage: vi.fn(), terminate: vi.fn() }
  vi.stubGlobal(
    'Worker',
    class {
      constructor() {
        return worker
      }
    },
  )
  vi.stubGlobal('fetch', async () => new Response(data))
  try {
    const graph = await engine([])
    const a = new AbortController()
    const old = graph.search([1], [2], false, [], a.signal)
    a.abort()
    await expect(old).rejects.toHaveProperty('name', 'AbortError')
    const current = graph.search([3], [4], false, [])
    worker.onmessage({ data: { id: 1, line: [1, 2] } })
    worker.onmessage({ data: { id: 2, line: [3, 4] } })
    await expect(current).resolves.toEqual([3, 4])
    graph.stop()
    expect(worker.terminate).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
  }
})

test('an entrance and an atlas camera are distinct targets', () => {
  const goals = approaches({ code: '051', walk: [145, 13] })
  expect(goals.map((g) => g.position)).toEqual([
    [130.2, 22.35],
    [135.46, 51.34],
  ])
  expect(approaches({ code: '077', i: stops.indexOf('ramo') })).toHaveLength(2)
  expect(approaches({ i: stops.indexOf('bechtel-study'), walk: [48, -308] })).toEqual([])
  const hall = approaches({ code: '032' })
  expect(hall.map((t) => t.name)).toEqual(['Southwest entrance', 'Northwest entrance'])
  for (const place of hall) expect(place.position[0]).toBeLessThan(-84)
  const tolman = approaches({ code: '127', name: 'Tolman-Bacher House' })
  expect(tolman[0].position[0]).toBeGreaterThan(-95)
  expect(approaches({ code: '127', name: 'Keck Center' })[0].position[0]).toBeLessThan(-123)
})

test('a walker cannot cut through a blocked X step on an otherwise clear diagonal', () => {
  const narrow = (x, z) => x > 0 && z === 0
  const walk = clearance({ ground: () => 0, blocked: narrow }, false)
  expect(walk([0, 0], [0.08, 0.08])).toBe(false)
  const rise = clearance(
    { ground: (x, z) => (narrow(x, z) ? 0.55 : 0), blocked: () => false },
    false,
  )
  expect(rise([0, 0], [0.08, 0.08])).toBe(false)
})

test('route progress projects onto the current segment without adding previous turns', () => {
  const path = [
    [1, 1],
    [4, 1],
    [4, 7],
    [10, 7],
  ]
  const result = progress(path, [4.3, 5])
  expect(result.gap).toBeCloseTo(0.3)
  expect(result.metres).toBeCloseTo(8)
  expect(result.rest).toEqual([
    [4, 5],
    [4, 7],
    [10, 7],
  ])
  expect(progress(path, [9, 7]).metres).toBeCloseTo(1)
})

test('a bike needs room for the wheels to change direction at departure', () => {
  const world = {
    ground: () => 0,
    bikeBlocked: (x, z, wheel) => wheel && Math.hypot(x - 0.42, z + 0.42) < 0.2,
  }
  const fits = clearance(world, true)
  expect(fits([0, 0], [2, 0])).toBe(true)
  expect(fits([0, 0], [2, 0], 0)).toBe(false)
  const walk = clearance({ ground: (x) => (x < 1 ? 0 : 0.26), blocked: () => false }, false)
  expect(walk([0, 0], [1.2, 0])).toBe(false)
})

test('arriving does not cause a detour, and stale path requests abort', async () => {
  const world = { ground: () => 0, blocked: () => false }
  const goal = { position: [2, 1] }
  const route = await journey({}, world, [2, 1], [goal], false)
  expect(route.metres).toBe(0)
  const controller = new AbortController()
  controller.abort()
  await expect(
    journey(
      { links: new Uint8Array(991 * 1137).fill(255) },
      world,
      [10, 8],
      [goal],
      false,
      controller.signal,
    ),
  ).rejects.toHaveProperty('name', 'AbortError')
})

test('indoor directions stay on the public side of a counter and avoid an exit', () => {
  const goal = indoorTarget('051')
  expect(indoorTarget('051', true).name).toMatch(/Pickup/)
  expect(indoorTarget('010')).toBeUndefined()
  const room = {
    blocked: (x, z) => Math.abs(x) > 6 || Math.abs(z) > 6 || (x > -1 && x < 3 && z > -3 && z < 0),
    exitTo: ({ x, z }) => x < -1 && z < 0,
  }
  const from = [0, 3]
  expect(acrossRoom(room, from, goal.position)).toBe(false)
  const { line } = roomPath(room, from, goal)
  expect(lengthOf(line)).toBeGreaterThan(8)
  expect(line.at(-1)).toEqual(goal.position)
  for (let i = 1; i < line.length; i++) expect(acrossRoom(room, line[i - 1], line[i])).toBe(true)
})

test('route captions avoid the map scale, zoom keys and compass on a narrow display', () => {
  expect(mapLabel(44, 266, 83, 332, false)).toEqual({ dx: 3.5, dy: -37 })
  expect(mapLabel(292, 257, 104, 332, false)).toEqual({ dx: -18, dy: -37 })
  expect(mapLabel(38, 70, 64, 332, true)).toEqual({ dx: 0, dy: 13 })
  expect(mapLabel(0, 0, 78, 332, false)).toBeUndefined()
  expect(mapLabel(-5, 125, 60, 332, true)).toBeUndefined()
})

test('flight uses real public thresholds and locks the entrance through takeoff', async () => {
  const { flightPath, flightBearing } = await import('../src/wayfinding/flight')
  const place = { code: '051', name: 'Red Door' }
  const [north, patio] = approaches(place)
  const [x, z] = patio.position
  const nearest = flightPath(place, { x, z })
  expect(nearest.goal).toEqual(patio)
  const locked = flightPath(place, { x, z }, north)
  expect(locked.line).toEqual([[x, z], north.position])
  expect(locked.metres).toBeGreaterThan(1)
  expect(flightPath({ i: stops.indexOf('bechtel-study') }, { x, z })).toBeUndefined()
  const turn = flightBearing([0, 0], [100, 0], Math.PI / 2 + Math.PI * 2)
  expect(turn.turn).toBeCloseTo(0)
  expect(turn.metres).toBe(100)
  expect(flightBearing([0, 0], [0, 2], 0).overhead).toBe(true)
})

test('an impossible first turn does not trigger repeated walking-tail searches', async () => {
  const links = new Uint8Array(campus.width * campus.height).fill(255)
  // A bike can start parallel to the map edge, but cannot turn inward as
  // its rear wheel would leave the playable area.
  const search = vi.fn((starts, ends, bike, excluded) => {
    const x = excluded.length + 1
    return [tile(0, 0), tile(x, 0), tile(x, 1), ends[0]]
  })
  const world = { ground: () => 0, bikeBlocked: (_, z) => z < 0, blocked: () => false }
  expect(await journey({ links, search }, world, [0, 0], [{ position: [0, 62] }], true)).toBeNull()
  expect(search.mock.calls.length).toBeLessThanOrEqual(7)
  expect(search.mock.calls.every(([, , bike]) => bike)).toBe(true)
})

test('a distant door with no bike clearance still offers a short walking finish', async () => {
  const links = new Uint8Array(campus.width * campus.height).fill(255)
  for (let x = 57; x <= 69; x++)
    for (let z = -6; z <= 6; z++) links[tile(x, z)] = 15
  const search = (starts, ends) => [starts[0], ends[0]]
  const world = { ground: () => 0, bikeBlocked: (x) => x > 58, blocked: () => false }
  const result = await journey({ links, search }, world, [0, 0], [{ position: [64, 0] }], true)
  expect(result.bike).toBe(true)
  expect(result.finish.at(-1)).toEqual([64, 0])
  expect(result.finish[0]).toEqual(result.line.at(-1))
  expect(lengthOf(result.finish)).toBeLessThanOrEqual(26)
})

// Unconnected nodes must have no inward edges either. One byte encodes
// both walking and cycling in the four forward directions.
test.each([
  ['Bechtel tree', 66, -273],
  ['Bechtel tree', 67, -269],
  ['Broad Café counter', -141, -231],
  ['Broad Café counter', -140, -232],
  ['Chen pier', -165, -306],
  ['Chen pier', -165, -294],
  ['Chen pier', -165, -290],
  ['Chen pier', -165, -279],
  ['Chen table', -167, -297],
  ['Linde table', -141, 137],
  ['Linde parapet', -143, 141],
  ['Church bicycle stand', -179, 6],
])('saved routes avoid the %s at %i, %i', (_, x, z) => {
  const bytes = readFileSync(new URL('../src/wayfinding/links.bin', import.meta.url))
  const links = expand(bytes, campus.width * campus.height)
  const index = tile(x, z)
  expect(links[index]).toBe(0)
  offsets(campus).slice(0, 4).forEach((offset, dir) => {
    expect(links[index - offset] & (0x11 << dir)).toBe(0)
  })
})

test.each([
  ['Chen table', -167, -297],
  ['Linde table', -141, 137],
  ['Linde parapet', -143, 141],
  ['Church bicycle stand', -179, 6],
  ['Bechtel sofa', 74.68, -300.48],
  ['Bechtel patio table', 71.36, -300.94],
  ['Bechtel planter', 43.4, -293.42],
])('the shared campus avoids the %s at %f, %f', (_, x, z) => {
  expect(staticBlock(x, z)).toBe(true)
})

test('the south Bechtel approach faces the recessed Moore Walk doors', () => {
  const south = approaches({ code: '014' }).find(p => p.name === 'South entrance')
  expect(south.face).toBe(0)
  const [x,z] = south.position
  expect(Math.abs(x-61.24)).toBeLessThan(.23)
  expect(z).toBeGreaterThan(-279.1)
  expect(z).toBeLessThan(-277.2)
  for(let i=0; i<=10; i++) expect(staticBlock(x, z+i*.4)).toBe(false)
})

test('the north Guggenheim approach faces its bronze doors across the break in the planting', () => {
  const portal = approaches({ code: '045' }).find((p) => p.name === 'North entrance')
  expect(Math.abs(portal.position[0] - 69.455)).toBeLessThan(.125)
  expect(portal.position[1]).toBeLessThan(109.27)
  expect(portal.face).toBe(Math.PI)
})

test('the shared field and both travel graphs keep the Throop phone clear of the plaza crossing', () => {
  const bytes = readFileSync(new URL('../src/wayfinding/links.bin', import.meta.url))
  const links = expand(bytes, campus.width * campus.height)
  // The marker is between nodes. Test both southbound edges, not just the endpoints.
  expect.soft(links[tile(-7, 103)] & 0x44).toBe(0)
  expect.soft(staticBlock(-6.95, 103.61)).toBe(true)
  for (const x of [-9,-8,-7,-6,-5]) expect(staticBlock(x, 102.2)).toBe(false)
})

test('a bike parallel to the shore eases away at a slight angle before turning inland', async () => {
  // Modelled on the pond edge at -57, 84. Turning north on the spot swings
  // the rear wheel over the water, but a shallow heading soon makes room.
  const shore = (_, z) => z > 0.125
  const world = { ground: () => 0, blocked: shore, bikeBlocked: shore, yaw: Math.PI / 2 }
  const from = [0, 0],
    goal = { position: [0, -10] }
  const fits = clearance(world, true)
  const slight = (11 * Math.PI) / 180
  const lead = [3 * Math.cos(slight), -3 * Math.sin(slight)]
  expect(fits(from, [0, -1], world.yaw)).toBe(false)
  expect(fits(from, lead, world.yaw)).toBe(true)
  expect(fits(lead, [lead[0], -10], heading(from, lead))).toBe(true)

  // Head north from the first usable start, then along the row to the target.
  const search = (starts, [end], bike, excluded) => {
    const [u, v] = waypoint(end)
    const routes = starts.map((start) => {
      const [x, z] = waypoint(start)
      const keys = []
      for (let j = z; j > v; j--) keys.push(tile(x, j))
      for (let i = x; i !== u; i += Math.sign(u - x)) keys.push(tile(i, v))
      return [...keys, end]
    })
    const open = (keys) =>
      !excluded.some(([a, b]) => keys.some((k, i) => k === a && keys[i + 1] === b))
    return routes.find(open) ?? null
  }
  const links = new Uint8Array(campus.width * campus.height).fill(255)
  const result = await journey({ links, search }, world, from, [goal], true)
  expect(result).not.toBeNull()
  expect(result.bike).toBe(true)
  expect(result.finish).toBeUndefined()

  const { line } = result
  expect(line[0]).toEqual(from)
  expect(line.at(-1)).toEqual(goal.position)
  const departure = angle(heading(line[0], line[1]) - world.yaw)
  expect(departure).toBeLessThan(0)
  expect(departure).toBeGreaterThan((-15 * Math.PI) / 180)
  expect(lengthOf(line.slice(0, 2))).toBeLessThan(6)
  let yaw = world.yaw
  for (let i = 1; i < line.length; i++) {
    expect(fits(line[i - 1], line[i], yaw), `leg ${i}`).toBe(true)
    yaw = heading(line[i - 1], line[i])
  }
})

test('a bike facing the destination makes a shallow turn round a post immediately ahead', async () => {
  const links = new Uint8Array(campus.width * campus.height).fill(255)
  const search = (_, [end]) => [...Array.from({length: 12}, (_, i) => tile(0, -i)), end]
  const post = (x,z) => Math.abs(x)<.23 && z< -2 && z> -2.3
  const world = { ground: () => 0, blocked: post, bikeBlocked: post, yaw: 0 }
  const from = [0,0], goal = { position: [0,-40] }
  const fits = clearance(world, true)
  expect(fits(from, goal.position, world.yaw)).toBe(false)
  const path = await journey({ links, search }, world, from, [goal], true)
  expect(path).not.toBeNull()
  expect(path.bike).toBe(true)
  expect(path.finish).toBeUndefined()
  expect(Math.abs(path.line[1][0])).toBeGreaterThan(.23)
  expect(fits(from,path.line[1],0)).toBe(true)
  expect(path.line.at(-1)).toEqual(goal.position)
})

test('entrance headings work in first-person links, including the angled Cahill landing', async () => {
  const { parseView } = await import('../src/app/viewPose')
  const buildings = structuredClone(data.buildings)
  for (const b of buildings) placeBuilding(b, grid.elevation)
  for (const visit of directory(points, buildings, waterEdges(data))) {
    for (const { entry, position: [x, z], face } of approaches(visit)) {
      if (!entry || face === undefined) continue
      const pose = parseView(`#at=${x},${z},${face},-0.04,0,0,first`)
      expect(pose, visit.name).toMatchObject({ x, z, yaw: face, firstPerson: true })
    }
  }
})
