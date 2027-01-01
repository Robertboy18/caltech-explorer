import { expect, test } from 'vitest'
import { acceptMove } from '../rooms/motion'
import { flightBlock } from '../rooms/playfield'
import { createWorld } from '../rooms/world'
import campus from '../public/data/campus.json'
import { grid, walk } from './terrainFixture'
import { buildingIndex } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { packPose } from '../src/together/protocol'

const buildings = structuredClone(campus.buildings.filter(b => ['014','057'].includes(b.code)))
for (const b of buildings) placeBuilding(b, grid.elevation)
const at = buildingIndex(buildings)
const dry = () => false
const room = () => ({ players:[], carts:[], world:createWorld(Date.UTC(2026,11,20,22)) })
const pose = (x,z,yaw,mode=0,y=walk(x,z)) => packPose({ x,z,yaw,mode,y,pitch:0,room:'' })

test.each([
  ['Fleming', 173.3, 106.2, -1.57],
  ['Bechtel', 73, -334.84, .52],
  ['Bechtel east',104.12,-340.84,.52],
])('%s leaves a way out when eight people use one link', (name,x,z,yaw) => {
  const group = room()
  const blocked = (u,v) => !!obstruction(at,dry,walk,u,v,undefined,false)
  for (let id=1; id<=8; id++) {
    const p = { id }
    group.players.push(p)
    const target = acceptMove(group,p,pose(x,z,yaw),1000,true).pose
    expect(target, 'visitor '+id).toBeTruthy()
    const { x:u, z:v } = target
    expect(blocked(u,v), [id,u,v].join()).toBe(false)
    expect([[.08,0],[-.08,0],[0,.08],[0,-.08]].some(([a,b])=>!blocked(u+a,v+b))).toBe(true)
    for (const q of group.players) if (p!==q)
      expect(Math.hypot(u-q.pose.x,v-q.pose.z)).toBeGreaterThanOrEqual(.58)
    p.pose = target
  }
})

test.each([
  ['Fleming', 173.3, 102.8, 107.1, .33, 10.2],
  ['Bechtel', 73, -335.8, -333.1, 9.01, 17.13],
])('%s blocks a flight through the wall and leaves the sky above it clear',
  (name,x,z,end,y,sky) => {
    for (const h of [y,sky]) {
      const group = room(), player = { id:1 }
      group.players.push(player)
      const from = pose(x,z,0,1,h), to = pose(x,end,0,1,h)
      const start = acceptMove(group,player,from,1000)
      expect(start.pose).toEqual(from)
      player.pose = from
      expect(acceptMove(group,player,to,1250).pose).toEqual(h===sky ? to : null)
    }
  })

test('flight stays clear under the covered passage and above the service recesses', () => {
  for (const [x,z,y] of [[173.3,107.1,.33],[169.14,106.95,.42],[177.44,107.26,.56],
    [25.7,-334.79,8],[42.3,-335,7],[71.46,-334.72,10.11],[73.86,-339.22,7.58],
    [75.1,-336.31,10.17],[104.1,-340.51,8]]) {
    expect(!!flightBlocked(at,dry,walk,x,z,y)).toBe(false)
    expect(flightBlock({x,z,y})).toBe(false)
  }
})

test('the service court walls stop low flights without raising the two-storey roof', () => {
  for (const [x,z] of [[21.47,-316.2],[19.46,-318.6],[19.46,-315.07],[74.72,-336.86]]) {
    expect(!!flightBlocked(at,dry,walk,x,z,8)).toBe(true)
    expect(flightBlock({x,z,y:8}),[x,z].join()).toBe(true)
    if (x < 22) expect(flightBlock({x,z,y:13.61})).toBe(false)
  }
})

test('the centimetre tolerance applies only around exposed panel edges', () => {
  for (const [x,z,y] of [[25.09,-334.11,7],[43.89,-333.79,7],[74.44,-333.79,7],
    [173.3,105.61,4],[173.3,108.25,4],[21.67,-318.35,7]]) {
    expect(!!flightBlocked(at,dry,walk,x,z,y)).toBe(true)
    expect(flightBlock({x,z,y}),[x,z,y].join()).toBe(true)
  }
  // The rounded coordinate can also represent a flight just outside.
  for (const [x,z,y] of [[173.3,105.61,.33],[20,-318.35,7],[104.1,-340,7]])
    expect(flightBlock({x,z,y}),[x,z,y].join()).toBe(false)
})
