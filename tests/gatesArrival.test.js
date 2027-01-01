import { readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import { data, visits, ui } from './visitFixture'
import { walk } from './terrainFixture'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { buildingIndex } from '../src/gameplay/geo'
import { obstruction } from '../src/gameplay/navigation'
import { places } from '../src/map/places'
import { waterEdges } from '../src/gameplay/water'
import { arrivalRadius, routeApproaches } from '../src/wayfinding/approaches'
import { flightPath } from '../src/wayfinding/flight'
import { expand } from '../src/wayfinding/grid'
import { clearance, journey, lengthOf, lookAhead, progress } from '../src/wayfinding/journey'
import { planner } from '../src/wayfinding/search'
import { arrivalBlock } from '../rooms/playfield'

const lab = visits.find((v) => v.code === '044')
const west = [35.52, 69.7]
const north = [60.75, 58.75]
const links = expand(readFileSync(new URL('../src/wayfinding/links.bin', import.meta.url)))
const graph = { links, search: planner(links, alignPaths(data.paths)) }
const at = buildingIndex(data.buildings),
  wet = waterEdges(data)
const world = {
  ground: walk,
  blocked: (x, z) => obstruction(at, wet, walk, x, z, undefined, false),
  bikeBlocked: (x, z, wheel) => obstruction(at, wet, walk, x, z, undefined, !wheel, wheel),
}

test('the view reported in #58 targets the southwest landing without moving the group stop', () => {
  const view = { x: 26.7, z: 79.2, yaw: 0.91 }
  const { goal } = flightPath(lab, view)
  expect(goal).toMatchObject({ position: west, face: Math.PI / 2, entry: true })
  expect(arrivalBlock(...west)).toBe(false)
  expect(flightPath({ ...lab, passing: true }, view).goal.position).toEqual(north)
  expect(flightPath(lab, { x: 61, z: 57 }).goal.position).toEqual(north)
})

test('enter Gates–Thomas on the landing and come out there, never through the guard', () => {
  const p = { x: 34.5, z: 69.7, yaw: Math.PI / 2, pitch: 0 }
  const rooms = places(p, { stop() {} }, undefined, { ...data, visits }, vi.fn(), {})
  function prompt(x, z) {
    Object.assign(p, { x, z })
    rooms.update({ running: false }, 0, false)
    const button = ui.$('#interact')
    return button.hidden ? '' : button.textContent
  }
  for (const [x, z] of [
    [34.5, 69.7],
    [35.52, 72.5],
    [35.52, 67],
    [34, 74],
  ])
    expect(prompt(x, z)).not.toContain('Gates')
  for (const [x, z] of [north, [57.11, 76.8], [91.405, 76.81], west])
    expect(prompt(x, z)).toContain('Enter Gates')
  rooms.interact()
  expect(rooms.reportPose().room).toBe('044')
  rooms.leave()
  expect([p.x, p.z]).toEqual(west)
})

test.each([
  [32, 78],
  [32, 61],
])('from %i,%i walk up the near flight without crossing the guard', async (x, z) => {
  const path = await journey(graph, world, [x, z], routeApproaches(lab), false)
  expect(path?.goal.position).toEqual(west)
  expect(path.line.at(-1)).toEqual(west)
  expect(path.line.at(-2)[1]).toBeCloseTo(z > 70 ? 73.9 : 65.4)
  const fits = clearance(world, false)
  for (let i = 1; i < path.line.length; i++) expect(fits(path.line[i - 1], path.line[i])).toBe(true)
  expect(path.metres).toBeCloseTo(lengthOf(path.line))
})

test('ride to the near steps and finish on foot, then take a route back out', async () => {
  const ride = await journey(graph, world, [32, 82], routeApproaches(lab), true)
  expect(ride.goal.position).toEqual(west)
  expect(arrivalRadius(ride)).toBeLessThan(0.75)
  expect(ride.finish).toEqual([ride.line.at(-1), west])
  expect(clearance(world, false)(...ride.finish)).toBe(true)
  expect(ride.metres).toBeCloseTo(lengthOf(ride.line) + lengthOf(ride.finish))
  const back = await journey(graph, world, west, [{ position: [32, 82] }], false)
  expect(back?.line.at(-1)).toEqual([32, 82])
  expect(back.line[0]).toEqual(west)
  for (let i = 1; i < back.line.length; i++)
    expect(clearance(world, false)(back.line[i - 1], back.line[i])).toBe(true)
})

test.each([
  [34.6, 73.9],
  [34.5, 65.4],
])('steer around the cheek at %s,%s, including after dismount', async (x, z) => {
  const from = [x, z],
    foot = [35.52, z],
    fits = clearance(world, false)
  const goals = routeApproaches(lab)
  const path = await journey(graph, world, from, goals, false)
  expect(fits(from, west)).toBe(false)
  for (const line of [path.line, [foot, west]]) {
    const next = lookAhead(progress(line, from).rest, from, false, false)
    expect(fits(from, next)).toBe(true)
    expect(next).toEqual(foot)
  }
  expect(path.line).toEqual([from, foot, west])
  const atFoot = await journey(graph, world, foot, goals, false)
  expect(atFoot.line).toEqual([foot, west])
  const back = await journey(graph, world, west, [{ position: [32, z > 70 ? 78 : 61] }], false)
  const point = [35.52, z > 70 ? 72.7 : 66.5]
  expect(lookAhead(progress(back.line, point).rest, point, false, false)).toEqual(foot)
})
