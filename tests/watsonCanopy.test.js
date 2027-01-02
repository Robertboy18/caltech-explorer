import { test, expect, vi } from 'vitest'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { arrivalBlock, flightBlock, staticBlock } from '../rooms/playfield'
import campus from '../public/data/campus.json'
import { obstruction, flightBlocked } from '../src/gameplay/navigation'
import { grid, walk } from './terrainFixture'
import { inside } from '../src/engine/polygons'
import { terraceBeds } from '../src/world/keck/keckEngineering'
import { Batch } from '../src/engine/build'
import { reflects } from '../src/materials/glazing'
import { createContacts } from '../src/gameplay/contacts'
import * as watsonModel from '../src/world/watson/watson'
import { watson, watsonObstacle } from '../src/world/watson/watson'

vi.mock('../src/world/grounds/waterForms', () => ({ spray() {} }))

// Surveyed roof edges and post estimates registered to the walkway.
const building = structuredClone(campus.buildings.find(o=>o.code==='095'))
placeBuilding(building,grid.elevation)
const at=buildingIndex([building])
const piers = [65.52, 72.87, 81, 88.64]
const pierZ = -139.18
const walkPad = 0.22
const bikePad = 0.52

function build(surfaces=campus.surfaces) {
  const boxes = [], vertices = [], contacts=createContacts()
  const b = new Proxy(
    {
      contacts,
      box: (...args) => boxes.push(args),
      quad: (...args) => vertices.push(...args.slice(0, 4)),
    },
    { get: (target, key) => target[key] ?? (() => {}) },
  )
  watson({ add() {} }, b, grid.elevation, surfaces)
  const base = grid.elevation(89.5, -165.1)
  return { boxes, contacts, vertices, roof: vertices.filter(([, y]) => y > base + 3) }
}

test('Watson roof rim matches the surveyed south, west and top edges', () => {
  const { roof } = build()
  expect(Math.abs(Math.max(...roof.map((p) => p[2])) + 138.85)).toBeLessThan(0.13)
  expect(Math.abs(Math.min(...roof.map((p) => p[0])) - 65.2)).toBeLessThan(0.13)
  expect(Math.abs(Math.max(...roof.map((p) => p[1])) - 5.55)).toBeLessThan(0.13)
  // The chamfer keeps the court side open.
  for (const [x, , z] of roof) expect(x - z).toBeLessThan(241.1)
})

test('four south piers reach from the ground to the Watson canopy', () => {
  const { boxes } = build()
  for (const x of piers) {
    const y = grid.elevation(x, pierZ)
    expect(
      boxes.some(
        ([u, v, z, , h]) =>
          Math.abs(u - x) < 0.15 &&
          Math.abs(z - pierZ) < 0.15 &&
          v - h / 2 < y + 0.1 &&
          v + h / 2 > y + 3.42,
      ),
      `pier at ${x}`,
    ).toBe(true)
    expect(watsonObstacle(x, pierZ, 0, walkPad), `pier at ${x}`).toBe(true)
  }
})

test('walkers and bikes pass between the south piers', () => {
  const gaps = piers.slice(1).map((x, i) => (x + piers[i]) / 2)
  const points = [
    ...gaps.flatMap((x) => [-138.6, pierZ, -139.8].map((z) => [x, z])),
    [74.09, -139.79],
  ]
  for (const [x, z] of points)
    for (const pad of [walkPad, bikePad])
      expect(watsonObstacle(x, z, 0, pad), `${x},${z} pad ${pad}`).toBe(false)
})

test('Watson canopy is solid only at roof height and leaves the court open', () => {
  for (const [x, z] of [
    [66, -150],
    [69.37, -139.5],
    [80, -141],
    [88, -145],
  ]) {
    expect(watsonObstacle(x, z, 5.35, walkPad), `roof at ${x},${z}`).toBe(true)
    for (const h of [0, 3.4, 5.95])
      expect(watsonObstacle(x, z, h, walkPad), `${x},${z} h ${h}`).toBe(false)
  }
  for (const [x, z] of [
    [64.6, -150],
    [80, -138.3],
    [85, -160],
    [89.5, -165.1],
  ])
    expect(watsonObstacle(x, z, 5.35, walkPad), `sky at ${x},${z}`).toBe(false)
})

test.each([false,true])('Watson has a continuous sheltered crossing and a clear door, bike %s',bike=>{
  const blocked=(x,z)=>!!obstruction(()=>false,()=>false,walk,x,z,undefined,bike)
  for(let x=68.85;x<=88;x+=.075) expect(blocked(x,-143.98),String(x)).toBe(false)
  for(let z=-137;z>=-148;z-=.1) expect(blocked(76.6,z),String(z)).toBe(false)
  expect(blocked(74.09,-139.79)).toBe(false)
  for(const x of piers) expect(blocked(x,pierZ)).toBe(true)
})

test('a flight uses the absolute roof height and the full body below the Watson soffit', () => {
  const blocked=(x,z,y)=>!!flightBlocked(()=>false,()=>false,walk,x,z,y)
  for(const [x,z] of [[66,-150],[69.37,-139.5],[80,-141],[88,-145]]) {
    for(const y of [3.9,6.62]) expect(blocked(x,z,y),[x,z,y].join()).toBe(false)
    for(const y of [4.06,5.31,6.45]) expect(blocked(x,z,y),[x,z,y].join()).toBe(true)
  }
  for(const x of piers) {
    for(const y of [2.4,4.3,6.45]) expect(blocked(x,pierZ,y),[x,y].join()).toBe(true)
    expect(blocked(x,pierZ,6.62)).toBe(false)
  }
})

test('both full approach legs stay rideable around the second and western piers',()=>{
  for (const id of [469,546]) {
    const [path]=campus.paths[id]
    for (let i=1;i<path.length;i++) {
      const [ax,az]=path[i-1], [bx,bz]=path[i]
      const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.04)
      for(let k=0;k<=n;k++) {
        const x=ax+(bx-ax)*k/n, z=az+(bz-az)*k/n
        expect(watsonObstacle(x,z,0,bikePad),[id,x,z].join()).toBe(false)
        expect(!!obstruction(at,()=>false,walk,x,z,undefined,true),[id,x,z].join()).toBe(false)
      }
    }
  }
})

test('a support reaches the soffit at the measured west return',()=>{
  const {boxes}=build()
  const post=boxes.find(([x,y,z,w,h])=>Math.abs(x-65.45)<.15 &&
    Math.abs(z+154.5)<.17 && y-h/2<1.02 && y+h/2>=4.4 && w<.8)
  expect(post).toBeDefined()
  expect(watsonObstacle(65.45,-154.5,1,.22)).toBe(true)
  expect(watsonObstacle(66.46,-154.5,1,.52)).toBe(false)
})

test('the lobby shelters the pavement and restores flights to the correct side',()=>{
  for(const [x,z] of [[66,-152],[69.37,-139.5],[80,-141],[88,-145]]) {
    const h=walk(x,z)
    expect(at.shelter(x,z,h)).toBeCloseTo(5.55)
    const restore=eye=>settledAltitude(at,walk,{x,z,alt:eye-h})+h
    expect(restore(3.69)).toBeCloseTo(3.69)
    expect(restore(4.81)).toBeCloseTo(7.55)
    expect(restore(6.85)).toBeCloseTo(7.55)
    expect(restore(8)).toBeCloseTo(8)
  }
  expect(at.shelter(89.5,-165.1,1)).toBe(1)
})

test('the shared room blocks piers and the overhead slab but keeps the aisle clear',()=>{
  for(const x of piers) {
    expect(staticBlock(x,pierZ),String(x)).toBe(true)
    expect(arrivalBlock(x,pierZ,true)).toBe(true)
    expect(flightBlock({x,z:pierZ,y:3})).toBe(true)
  }
  for(const [x,z] of [[69.37,-139.5],[80,-141],[88,-145],[66,-150]]) {
    expect(staticBlock(x,z),[x,z].join()).toBe(false)
    for(const y of [3.89,6.82]) expect(flightBlock({x,z,y})).toBe(false)
    for(const y of [4.11,5.62]) expect(flightBlock({x,z,y})).toBe(true)
  }
})

test('two independent trees flank the lobby in the surveyed planting beds',()=>{
  const trees=watsonModel.approachTrees
  expect(trees).toHaveLength(2)
  for(const [j,id] of [392,434].entries()) {
    const [x,z,,h,,,,spread]=trees[j]
    expect(inside(campus.surfaces[id][1],x,z)).toBe(true)
    expect(Math.abs(h + walk(x,z) - [11.49,14.22][j])).toBeLessThan(.5)
    expect(spread).toBeGreaterThan(.65)
  }
})

test('the curved bed reaches the front rim, the white planter and cylindrical bin have contact',()=>{
  const {contacts,vertices}=build()
  expect(vertices.some(([x,y,z])=>x>68 && x<71 && z> -135.1 && y>walk(x,z)+.16)).toBe(true)
  for (const [x,z] of [[72.2,-135.74],[85.13,-139.88]]) {
    const y=walk(x,z)
    expect(contacts.hits(x,z,.1,y,y+.5)).toBe(true)
    expect(contacts.hits(x,z,.1,y+1.45,y+2)).toBe(false)
  }
  for (const [u,v] of [[73.5,-135.8],[83.45,-139.8],[76.6,-145.1]])
    expect(contacts.hits(u,v,.36,walk(u,v),walk(u,v)+1.9)).toBe(false)
})

test('the light square and the warmer roof face lie inside the Watson coping',()=>{
  const {boxes}=build()
  expect(boxes.some(([x,y,z,w,h,d])=>x>75.5 && x<77.5 && z< -147 && z> -151 &&
    w>=1.6 && d>=1.6 && y>5.545 && y+h/2<5.635)).toBe(true)
})

test('the approach stays planted after the Keck terrace combines survey beds',()=>{
  const data=structuredClone({surfaces:campus.surfaces})
  terraceBeds(data)
  const nearTree=({vertices})=>vertices.filter(([x,y,z])=>
    x>67 && x<72 && z> -138 && z< -134.15 && y>walk(x,z)+.1)
  const before=nearTree(build())
  expect(before.length).toBeGreaterThan(80)
  expect(nearTree(build(data.surfaces))).toEqual(before)
})

test('dark Watson lobby lights reflect trees without office blinds under the canopy',()=>{
  const panels=build().boxes.filter(([, ,z,w,,d])=>z===-146.75 && w>1 && d===.08)
  expect(panels.length).toBeGreaterThan(7)
  for (const panel of panels) expect(reflects(panel[6])).toBe(5)
})

test.each([[69.37,-139.5,3],[89.45,-147,4.1]])('restore puts flight in open space on the first frame at %f,%f',(x,z,alt)=>{
  const floor=walk(x,z)
  const clear=settledAltitude(at,walk,{x,z,alt})
  expect(settledAltitude(at,walk,{x,z,alt:clear})).toBeCloseTo(clear)
  expect(!!flightBlocked(at,()=>false,walk,x,z,clear+floor)).toBe(false)
  expect(flightBlock({x,y:clear+floor,z})).toBe(false)
})

test('the Watson lobby is a single dimly lit space including its transom',()=>{
  const b=new Batch()
  watson({add(){}},b,grid.elevation,campus.surfaces)
  const lamps=new Float32Array(b.count)
  for(const [start,n,glow] of b.lamps) lamps.fill(glow,start,start+n)
  const panels=[]
  for (let i=0;i<b.count;i++) {
    if((b.panes[i]&31)===5 && Math.abs(b.p[i*3+2]+146.75)<.05)
      panels.push(lamps[i])
  }
  expect(panels.length).toBeGreaterThanOrEqual(12*36)
  expect(Math.min(...panels)).toBeGreaterThan(0)
  expect(Math.max(...panels)).toBeLessThan(.19)
  expect(new Set(panels).size).toBe(1)
})

test.each(watsonModel.lobbyDoors.map(({x,z})=>[x,z]))('a restored flight cannot stick in the lintel at %f,%f',(x,z)=>{
  const floor=walk(x,z)
  const restore=alt=>settledAltitude(at,walk,{x,z,alt})
  expect(restore(2.22)).toBeCloseTo(2.22)
  for (const alt of [2.5,2.6,2.7]) {
    const clear=restore(alt), eye=clear+floor
    expect(restore(clear)).toBeCloseTo(clear)
    for (const [X,Z] of [[x,z],[x+.04,z],[x,z-.04]]) {
      expect(!!flightBlocked(at,()=>false,walk,X,Z,eye)).toBe(false)
      expect(flightBlock({x:X,z:Z,y:eye})).toBe(false)
    }
  }
})
