import { expect, test } from 'vitest'
import campus from '../public/data/campus.json'
import { grid, survey } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, roofAt, obscured } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { createContacts } from '../src/gameplay/contacts'
import { courtArcades, courtPlantings } from '../src/world/houses/residenceArcades'
import { umbrellaOrange } from '../src/world/grounds/commons'
import { patioFurniture, averyTables } from '../src/world/hameetman/terrace'
import { facadeBay } from '../src/world/houses/facades'

const o = structuredClone(campus.buildings.find(b => b.code === '099'))
placeBuilding(o,grid.elevation)
const buildings = buildingIndex([o])
const ground = walkingSurface(survey,grid.elevation,stepIndex())
const flying = (x,z,h) => !!flightBlocked(buildings,()=>false,ground,x,z,h)

test('the tall bay rises only above the northwest corner of the south court', () => {
  expect(roofAt(o,144.57,-298.08)).toBeCloseTo(16.18,1)
  expect(roofAt(o,147.44,-295.2)).toBeGreaterThan(14.9)
  expect(roofAt(o,140,-285)).toBe(o.top)
  expect(flying(144.57,-298.08,16)).toBe(true)
  expect(flying(144.57,-298.08,17.79)).toBe(false)
  expect(flying(140,-285,16)).toBe(false)
  // Under the narrow eave the outer wall is recessed.
  expect(buildings(147.57,-295.075,8)).toBeFalsy()
  expect(buildings(147.57,-295.075,14.97)).toBe(o)
  expect(buildings(147.89,-294.785,14.97)).toBeFalsy()
})

function bay(edge) {
  const [x,z] = o.p[edge], [u,v] = o.p[edge+1]
  const len = Math.hypot(u-x,v-z)
  const pos = (a,h,d) => [x+((u-x)*a-(v-z)*d)/len,o.base+h,z+((v-z)*a+(u-x)*d)/len]
  const planes=[],boxes=[]
  let tints=0
  const drawn=facadeBay({},o,len,(...args)=>planes.push(args),(...args)=>boxes.push(args),pos,
    ()=>{tints++;return .23},grid.elevation,edge)
  expect(drawn).toBe(true)
  expect(tints).toBe(2)
  return {planes,boxes,len}
}

test('the tall bay replaces both sets of generic windows without changing later tints', () => {
  const {planes,boxes,len}=bay(12)
  const threshold=grid.elevation(147.5,-295.145)-o.base
  const panes = planes.filter(([u,h,w,d])=>h < threshold+.48 && w>.6 && w<1 && d>1.6)
  expect(panes).toHaveLength(2)
  expect(panes[0][0]+panes[1][0]+panes[1][2]).toBeCloseTo(len,2)
  const guard = boxes.filter(([u,v,w,h])=>v>threshold+3.7 && v<threshold+4.4 && w<.06 && h>.71 && h<1.2)
  expect(guard.length).toBeGreaterThan(8)
  expect(bay(13).planes).toHaveLength(0)
})

const contacts=createContacts(), quads=[]
const draw = new Proxy({contacts,steps:{shrubs:[]},quad(...v){quads.push(v)}},
  {get:(obj,k)=>obj[k]??(()=>{})})
courtArcades(draw,grid.elevation)

test('the paired handrails descend across the east treads, short of the bike lane', () => {
  for (const z of [-291.35,-292.24]) {
    for (const x of [157.03,157.81,158.38]) {
      const y = ground(x,z)
      expect(contacts.hits(x,z,.04,y+.61,y+1.07)).toBe(true)
      expect(contacts.hits(x,z,.04,y+1.3,y+2.8)).toBe(false)
    }
    expect(contacts.hits(156.46,z,.37,3.5,6)).toBe(false)
  }
})

test('eight groups of four pavers sit level with their own side of the stair', () => {
  const pavers = quads.filter(([a])=>a[0]>152 && a[0]<159 && a[2]<-278 && a[2]>-292)
  expect(pavers).toHaveLength(32)
  for (const q of pavers) for (const [x,y,z] of q.slice(0,4)) {
    expect(y-ground(x,z)).toBeGreaterThan(0)
    expect(y-ground(x,z)).toBeLessThan(.017)
  }
})

test('the filmed green shade and orange east shades face the wide mature canopy', () => {
  const tree = courtPlantings.find(([x,z])=>x===159.4 && z===-293.8)
  expect(tree[7]).toBeGreaterThan(1.18)
  const fabric = new Map()
  patioFurniture({box(){},cyl(){},quad([x,h,z],b,c,d,color) {
    if (h-ground(x,z)>2.75) fabric.set(x,color)
  }},ground,averyTables)
  expect(fabric.get(150)).toBe('#276458')
  expect(fabric.get(165)).toBe(umbrellaOrange)
})

test('the cap blocks sight of distant labels without hiding them above the neighboring roof', () => {
  const through = (z,y) => obscured(buildings,{x:71,y,z},{x:264,y,z})
  expect(through(-298.08,14.78)).toBe(true)
  expect(through(-298.08,15.7)).toBe(true)
  expect(through(-298.08,16.8)).toBe(false)
  expect(through(-285,15.7)).toBe(false)
})
