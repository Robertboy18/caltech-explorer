import { expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { courtArcades, courtPlantings } from '../src/world/houses/residenceArcades'
import { averyBarrier } from '../src/world/avery/avery'
import { canRide, ride, tyreRadius, bikeRadius } from '../src/gameplay/motion'
import { createWorld } from '../rooms/world'
import { acceptMove } from '../rooms/motion'
import { staticBlock } from '../rooms/playfield'
import { averyTables, patioFurniture, terrace } from '../src/world/hameetman/terrace'
import { grid } from './terrainFixture'

const at = [159.4, -293.8]
const nearAvery = ([x, z]) => x > 135 && x < 204 && z > -301 && z < -271

const boxes = []
const contacts = createContacts()
const batch = new Proxy(
  { contacts, box: (...args) => boxes.push(args), steps: { shrubs: [] } },
  { get: (target, name) => target[name] ?? (() => {}) },
)
courtArcades(batch, grid.elevation)
const y = grid.elevation(...at)
const hits = (x, z, radius) => contacts.hits(x, z, radius, y - 1, y + 2)

test('one mature broadleaf tree stands beyond the Avery terrace', () => {
  const trees = courtPlantings.filter(nearAvery)
  expect(trees).toHaveLength(1)
  const [x, z, type, height, , , , spread] = trees[0]
  expect([x, z, type, height]).toEqual([...at, 0, 9.7])
  expect(Number.isFinite(spread)).toBe(true)
})

test('the tree has a low solid well', () => {
  const soil = boxes.find(([x, , z, w]) => x === at[0] && z === at[1] && w > 1)
  expect(soil[4]).toBeLessThan(0.6)
  const top = soil[1] + soil[4]/2
  expect(top).toBeLessThan(y + .245)
  for (let dz=-.64; dz<=.64; dz+=.02)
    expect(top).toBeGreaterThan(grid.elevation(at[0],at[1]+dz) + .005)
  expect(hits(...at, 0)).toBe(true)
  expect(contacts.hits(...at, 0, y + 0.3, y + 2)).toBe(false)
})

test('the well alone leaves the entire centre corridor clear', () => {
  const centre = (159.38 + 168.51) / 2
  for (let z = -300; z <= -278; z += 0.25) expect(hits(centre, z, 0.5)).toBe(false)
})

test('two short iron rails follow the north stair without obstructing the walkway on either side',()=>{
  for(const x of [162.31,163.19]){
    for(let i=0;i<32;i++){
      const z=-294.16+i*.05, bottom=grid.elevation(x,z)
      expect(contacts.hits(x,z,.02,bottom,bottom+.78)).toBe(true)
      expect(contacts.hits(x,z,.03,bottom+1.28,bottom+2.4)).toBe(false)
    }
    // Two extensions over level paving, one on the top and one at the foot.
    const fittings=boxes.filter(([u,h,z,w])=>Math.abs(u-x)<.04 && w<.065 && z< -292 && z> -295 && h>4.4)
    expect(fittings.length).toBeGreaterThanOrEqual(3)
  }
})

test('the fired-clay inserts continue across the upper walk in groups of four',()=>{
  const tiles=[]
  const clay=['#ad604b','#b56349','#a9533f','#b9795e']
  const b=new Proxy({contacts:createContacts(),steps:{shrubs:[]},
    quad(a,c,d,e,finish){
      if(a[0]>150 && a[0]<169 && a[2]<-294 && a[2]>-300 && clay.includes(finish))
        tiles.push({corners:[a,c,d,e],finish})
    }},{get:(obj,k)=>obj[k]??(()=>{})})
  courtArcades(b,grid.elevation)
  for(const center of [151.7,157.2,162.8,168.3]){
    const group=tiles.filter(t=>Math.abs(t.corners[0][0]-center)<.44)
    expect(group.map(t=>t.finish).sort()).toEqual([...clay].sort())
    const quadrants=group.map(({corners:[a,,d]})=>
      [Math.sign((a[0]+d[0])/2-center),Math.sign((a[2]+d[2])/2+294.94)].join())
    expect(new Set(quadrants)).toEqual(new Set(['-1,-1','-1,1','1,-1','1,1']))
  }
  for(const tile of tiles)for(const [x,h,z] of tile.corners) {
    expect(h-grid.elevation(x,z)).toBeGreaterThan(.002)
    expect(h-grid.elevation(x,z)).toBeLessThan(.024)
  }
})

test('the actual aisle between the northern table pair fits a bicycle with the planter in place',()=>{
  const full=createContacts()
  const site=new Proxy({contacts:full,steps:{shrubs:[]}},{
    get:(target,name)=>target[name]??(()=>{}),
  })
  courtArcades(site,grid.elevation)
  patioFurniture(site,grid.elevation,averyTables)
  expect(averyBarrier(163.945,-300,0,.36)).toBe(true)
  expect(full.hits(165,-290,.36,y-1,y+2)).toBe(true)
  for (let z=-299.5;z<=-278;z+=.05) {
    const bottom=grid.elevation(161,z)
    expect(averyBarrier(161,z,0,.36)).toBe(false)
    expect(full.hits(161,z,.36,bottom,bottom+2.1),String(z)).toBe(false)
  }
})

test('the slatted dining groups have darker wood than the Red Door terrace', () => {
  const tops = []
  const drawing = { box(){}, quad(){}, cyl(x,y,z,r,h,finish) {
    if (r > .6 && r < .7 && h < .05) tops.push(finish)
  } }
  patioFurniture(drawing, grid.elevation, averyTables)
  expect(tops).toHaveLength(averyTables.length)
  for (const finish of tops) expect(parseInt(finish.slice(1,3),16)).toBeLessThan(130)
})

test('the room mask includes the tables and all four chairs around each', () => {
  const missing = []
  const check = (x,z) => { if (!staticBlock(x,z)) missing.push([x,z]) }
  terrace({table:check,chair:check,shade(){}},averyTables)
  expect(missing).toEqual([])
})

test.each([[158.32,-283.93,0],[158.55,-282.16,0],[148.2,-282.4,5.99]])('a second arrival at %s, %s misses every chair', (x,z,yaw) => {
  const furniture = createContacts()
  const batch = new Proxy({contacts:furniture}, {get:(obj,name)=>obj[name]??(()=>{})})
  patioFurniture(batch,grid.elevation,averyTables)
  const a={id:1}, b={id:2,pose:{x,z,y:grid.elevation(x,z),yaw,pitch:0,mode:0,room:''}}
  const s = {players:[a,b],world:createWorld(Date.UTC(2026,11,20)),carts:[]}
  const {pose,correct} = acceptMove(s,a,{...b.pose},2000,true)
  expect(correct).toBe(true)
  expect(furniture.hits(pose.x,pose.z,.22,pose.y,pose.y+1.8)).toBe(false)
})

test.each([[148.05,-283.9,0],[148.2,-281.8,4.72]])(
  'a relocated bike at %s, %s clears the chairs with both wheels and can roll away', (x,z,yaw) => {
  const contacts = createContacts()
  const batch = new Proxy({contacts}, {get:(obj,name)=>obj[name]??(()=>{})})
  patioFurniture(batch,grid.elevation,averyTables)
  const height=grid.elevation
  const a={id:1}, b={id:2,pose:{x,z,y:height(x,z),yaw,pitch:0,mode:2,room:''}}
  const s={players:[a,b],world:createWorld(Date.UTC(2026,11,20)),carts:[]}
  const blocked=(x,z,wheel)=>contacts.hits(x,z,wheel?tyreRadius:bikeRadius,height(x,z),height(x,z)+(wheel ? .74 : 2.1))
  const {pose,correct} = acceptMove(s,a,{...b.pose},2000,true)
  expect(correct).toBe(true)
  expect(pose.mode).toBe(2)
  expect(canRide(pose.x,pose.z,pose.yaw,height,blocked)).toBe(true)
  expect([.12,-.12].some(d=>ride({...pose},0,d,height,blocked))).toBe(true)
  // The original player's exact, clear position remains legal.
  s.players=[b]
  expect(acceptMove(s,b,{...b.pose},2050,true).correct).toBe(false)
})
