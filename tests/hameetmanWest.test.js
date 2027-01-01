import { expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { hameetman } from '../src/world/hameetman/hameetman'
import { grid } from './terrainFixture'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, roofAt } from '../src/gameplay/geo'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { createWorld } from '../rooms/world'
import { teammateLanding } from '../rooms/teleport'
import { staticBlock, ground as shared } from '../rooms/playfield'

const boxes = [], glass = []
const contacts = createContacts()
const base = grid.elevation(118, 24)
hameetman({
  contacts, box: (...args) => boxes.push(args), quad() {}, tread() {},
  fine: draw => draw(),
}, { base }, { quad: (...args) => glass.push(args.slice(0, 4)) }, grid.elevation)

test('the west screen spans the recess with a covered break in front of the doors', () => {
  const fins = boxes.filter(([x,,z,w,h,d]) =>
    x > 113.72 && x < 114.03 && z > 45 && z < 53.7 && w < .31 && d < .092 && h > 4)
  expect(fins.length).toBeGreaterThanOrEqual(35)
  expect(fins.length).toBeLessThanOrEqual(42)
  const door = fins.filter(([,,z]) => z > 51.25)
  expect(door.length).toBeGreaterThan(7)
  const sill = ([,y,,,h]) => y - h / 2
  expect(door.every(post => sill(post) > base + 2.59)).toBe(true)
  expect(fins.filter(([,,z]) => z < 50.7).every(post => sill(post) < base - .08)).toBe(true)
  const panes = glass.filter(points => points.every(([x,,z]) => x < 114.5 && z > 44.9 && z < 53.8))
  expect(panes.some(points => points[0][0] < 113 && points.some(([x]) => x > 113.7))).toBe(true)
  expect(panes.some(points => points.every(([x]) => x > 113.85 && x < 114.4))).toBe(true)
})

test('the northbound approach is clear and a bicycle cannot cross the basement rail', () => {
  function hit(x,z,r) {
    const grade = grid.elevation(x,z)
    return contacts.hits(x,z,r,grade+.04,grade+1.78)
  }
  for (let z=49.94; z<=52.73; z+=.04)
    for (let x=108; x<=113.2; x+=.28) expect(hit(x,z,.42),[x,z].join()).toBe(false)
  for(let z=53.97;z<61.9;z+=.1) expect(hit(112.4,z,.2),String(z)).toBe(true)
  expect(hit(114,62,.22)).toBe(true)
  expect(hit(113.82,46,.22)).toBe(true)
  expect(hit(111.6,56,.42)).toBe(false)
  expect(contacts.hits(112.89,52,.06,base+2.6,base+3.13)).toBe(true)
})

test('both flights have steps and a landing beyond the screened glass',()=>{
  for(const x of [115.18,114.51]) {
    const run=boxes.filter(([a,,z,w,h,d])=>a===x && z>46.3 && z<50.2 &&
      w>.45 && w<.7 && h<.08 && d>.22 && d<.46)
    expect(run.length).toBeGreaterThan(9)
    const heights=run.sort((a,b)=>a[2]-b[2]).map(p=>p[1])
    expect(Math.abs(heights.at(-1)-heights[0])).toBeGreaterThan(1.8)
    expect(heights.at(-1)>heights[0]).toBe(x<115)
  }
})

test('west racks stand north of the lit bed and leave the cycleway and door clear', () => {
  const lights = [], frame = []
  const obstacles = createContacts()
  hameetman({
    contacts: obstacles, box: (...part) => frame.push(part),
    cyl: (...part) => lights.push(part), quad() {}, tread() {},
  }, {base}, null, grid.elevation)
  const hit = (x,z,r=.14,low=.07,high=1.38) => {
    const grade = grid.elevation(x,z)
    return obstacles.hits(x,z,r,grade+low,grade+high)
  }
  const hoops = frame.filter(([x,y,z,w,h,d]) =>
    x > 109 && x < 111 && z > 40.7 && z < 48.3 && w > .76 && h < .11 && d < .11 &&
    y - grid.elevation(x,z) > .68)
  expect(hoops.length).toBeGreaterThanOrEqual(6)
  for(const [x,,z,w] of hoops) {
    expect(hit(x,z)).toBe(true)
    expect(hit(x-w/2,z)).toBe(true)
    expect(hit(x,z,.12,1.1,1.7)).toBe(false)
  }
  const bulb = lights.find(([x,,z,,,tint]) => x>109 && x<112 && z>48.25 && z<49.55 && tint==='#fff3d4')
  expect(bulb).toBeDefined()
  expect(hit(bulb[0],bulb[2])).toBe(true)
  for (let z=39;z<50;z+=.12) expect(hit(107.1,z,.45)).toBe(false)
  for (let x=105.1;x<=113;x+=.13) {
    for (const z of [50.47,51.46,52.39]) expect(hit(x,z,.45)).toBe(false)
  }
})

test('the stair tower cap clears flight at a single level across the south roof break', () => {
  const building = structuredClone(data.buildings.find(b => b.code === '051'))
  placeBuilding(building,grid.elevation)
  const at = buildingIndex([building])
  const cap = boxes.find(([x,y,z]) => x < 115.3 && z > 49 && z < 50 && y > base+9)
  const [x,y,z,w,h,d] = cap
  for(const u of [x-w/2+.003, x, x+w/2-.003]) {
    for(const v of [z-d/2+.003,52.98,53.25,z+d/2-.003]) {
      expect(at(u,v,y)).toBe(building)
      expect(roofAt(building,u,v)).toBeCloseTo(y+h/2,3)
      expect(at(u,v,y+h/2+.59)).toBeFalsy()
    }
  }
  for (const u of [x-w/2,x+w/2].map(Math.fround)) {
    for (const v of [z-d/2,z+d/2].map(Math.fround)) {
      expect(at(u,v,y)).toBe(building)
      expect(flightBlocked(at,()=>false,grid.elevation,u,v,y)).toBeTruthy()
    }
  }
  expect(at(117,53.66,base+10)).toBe(building)
  expect(at(114.12,54.13,base+6)).toBeFalsy()
})

test('screened stair strings align with their posts and the opening clears every tread', () => {
  for (const x of [115.18,114.51]) {
    const posts = boxes.filter(([a,,z,w,h]) =>
      Math.abs(x - a) < .33 && z > 46.3 && z < 50.2 && h > .91 && h < 1.09 && w < .05)
    const rail = boxes.find(([a,,z,w,h,d]) =>
      Math.abs(x - a) < .33 && z > 47.7 && z < 48.4 && h < .06 && w < .06 && d > 4)
    expect(posts).toHaveLength(4)
    for(const [u,y,v,,h] of posts) {
      expect(Math.abs(rail[0]-u)).toBeLessThan(.02)
      expect(Math.abs(y+h/2-(rail[1]-(v-rail[2])*Math.tan(rail[9])))).toBeLessThan(.046)
    }
  }
  const treads = boxes.filter(([x,,z,w]) => x===114.51 && z>46.3 && z<50.2 && w>.6)
  expect(treads).toHaveLength(12)
  for(const [x,y,z,w,h,d] of treads) {
    const hit = boxes.filter(([u,v,t,a,b,c,,,,pitch=0]) => {
      if (Math.abs(u-x)>=(w+a)/2-.01 || Math.abs(z-t)>=(d+c)/2-.01 || a<.37 || c<.51) return false
      // Sample the pitched soffit at this tread, not at its midspan.
      const bottom = v-(z-t)*Math.tan(pitch)-b/2/Math.cos(pitch)
      return bottom>y+h/2 && bottom<y+h/2+1.96
    })
    expect(hit).toHaveLength(0)
  }
})

test('a shared jump to the rack row or bollard always gives the visitor room to step away', () => {
  const ground = Object.assign((x,z) => grid.elevation(x,z), { contacts })
  const clear = (x,z) => !obstruction(()=>null,()=>false,ground,x,z)
  const pose = (x,z) => ({x,z,y:shared(x,z),mode:0,room:'',sitting:false,pitch:0,yaw:-Math.PI/2})
  const a = {id:1,pose:pose(-26,-28)}, b = {id:2}
  const s = { world:createWorld(Date.UTC(2026,11,20,22)),players:[a,b],carts:[] }
  const hoops = Array.from({length:8},(_,i)=>[110.28,41.51+i*.881])
  for(const [x,z] of [...hoops,[110.83,49.02]]) {
    b.pose = pose(x-1.6,z)
    expect(clear(b.pose.x,z)).toBe(true)
    const hit = teammateLanding(s,a,b,1000)
    expect(hit).toBeDefined()
    expect(clear(hit.x,hit.z),[x,z,hit.x,hit.z].join()).toBe(true)
    const angles = Array.from({length:32},(_,i)=>i*Math.PI/16)
    expect(angles.some(t=>clear(hit.x+.075*Math.cos(t),hit.z+.075*Math.sin(t)))).toBe(true)
    expect(staticBlock(x,z)).toBe(true)
  }
  for(let z=40;z<51;z+=.1) expect(staticBlock(107.1,z)).toBe(false)
})
