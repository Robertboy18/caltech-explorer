import { test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { Scene } from 'three'
import { carts } from '../src/gameplay/carts'
import { Batch } from '../src/engine/build'
import { grid } from './terrainFixture'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { approaches } from '../src/wayfinding/approaches'
import { driveToEntrance } from '../src/wayfinding/cartAccess'
import { journey, clearance } from '../src/wayfinding/journey'
import { expand } from '../src/wayfinding/grid'
import { planner } from '../src/wayfinding/search'
import { cartFits, roadGraph, driveRoute } from '../src/gameplay/navigation/drive'
import { createContacts } from '../src/gameplay/contacts'
import { fieldPorch } from '../src/world/athletics/fieldPorch'
import { bikeRadius } from '../src/gameplay/motion'
import campus from '../public/data/campus.json'

const gym = { code: '003' }
const paths = alignPaths(campus.paths)
const graph = roadGraph(paths)
const contacts = createContacts()
fieldPorch(new Batch({ contacts, bench() {} }), grid.elevation)
// Trunk at the east end of the walk between the two pools.
contacts.circle(-168.883, 411.372, .202, -3, 0)
const obstacle = (x,z,driving) => contacts.hits(x,z,driving ? bikeRadius : .22,grid.elevation(x,z),grid.elevation(x,z)+2.1)
const fits = cartFits((x,z) => obstacle(x,z,true))

async function trip(from, place, check = fits) {
  const goals = approaches(place)
  return driveToEntrance(graph, from, place, goals, check)
}

test.each([
  ['west', [-218,390.14], [-194.4,390.15]],
  ['east', [-71,412.38], [-165.6,412.12]],
])('a cart arriving from the %s parks before the posts and keeps the gym door for the walk', async (_,from,stop) => {
  const route = await trip(from,gym)
  expect(route).toBeTruthy()
  expect(route.goal).toEqual(approaches(gym)[0])
  const end = route.line.at(-1)
  expect(end[0]).toBeCloseTo(stop[0],1)
  expect(end[1]).toBeCloseTo(stop[1],1)
  expect(route.walk).toBeCloseTo(Math.hypot(end[0]-route.goal.position[0],end[1]-route.goal.position[1]),3)
  expect(route.walk).toBeGreaterThan(12)
  expect(route.walk).toBeLessThan(22)
  for(let i=1;i<route.line.length;i++) expect(fits(route.line[i-1],route.line[i])).toBe(true)

  // Parking puts the same cart back in the obstacle list. Check the real
  // exit side and packed network rather than walking from the cart centre.
  const [x,z] = end, [a,b] = route.line.at(-2)
  const player = { x, z, yaw: Math.atan2(x-a,b-z) }
  const fleet = carts(new Scene(),grid.elevation,obstacle)
  fleet.place(1,player)
  fleet.enter(fleet.models[1],player)
  expect(fleet.blocked(x,z,player.yaw)).toBe(false)
  fleet.leave(player)
  const world = {
    ground:grid.elevation,
    blocked:(u,v) => obstacle(u,v,false) || fleet.parked(u,v),
  }
  expect(world.blocked(x,z)).toBe(true)
  expect(world.blocked(player.x,player.z)).toBe(false)
  const links = expand(readFileSync(new URL('../src/wayfinding/links.bin',import.meta.url)))
  const engine = { links, search:planner(links,paths) }
  const walk = await journey(engine,world,[player.x,player.z],approaches(gym),false)
  expect(walk.line.at(-1)).toEqual(route.goal.position)
  expect(walk.metres).toBeLessThan(32)
  const clear = clearance(world,false)
  for(let j=1;j<walk.line.length;j++) expect(clear(walk.line[j-1],walk.line[j])).toBe(true)
})

test('the Braun drop-off does not replace cart race gates or an unrelated destination',async()=>{
  for (const place of [{...gym, atWheel:true}, {code:'051'}]) {
    const from = [168.5,-109]
    const door = await driveRoute(graph,from,approaches(place),()=>true)
    expect(door).toBeTruthy()
    expect(await trip(from,place,()=>true)).toEqual(door)
  }
})
