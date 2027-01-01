import { describe, expect, it } from 'vitest'
import { hameetman } from '../src/world/hameetman/hameetman'
import { buildingIndex, roofAt, settledAltitude } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { grid } from './terrainFixture'
import data from '../public/data/campus.json'

const BASE = 10
const TILT = -0.061
// The Facilities aerial resolves the stair panels and a step in the north array.
// LA B23 gives the roof heights. Keep the unoccupied pockets between them.
const SOUTH = [{ x0: 126.5, x1: 146.9, z0: 54.8, z1: 66.5 }]
const NORTH = [
  { x0: 117.6, x1: 131.88, z0: 27, z1: 35.05 },
  { x0: 121.68, x1: 131.88, z0: 35.05, z1: 50 },
  { x0: 119.64, x1: 121.68, z0: 37.35, z1: 43.1 },
  { x0: 117.6, x1: 119.64, z0: 39.65, z1: 41.95 },
  { x0: 114.6, x1: 118.2, z0: 47.8, z1: 51.8 },
]

function build() {
  const boxes = []
  const builder = {
    box: (x, y, z, w, h, d, color, ry, rz, rx) =>
      boxes.push({ x, y, z, w, h, d, color, ry, rz, rx }),
    fixtures: [],
    contacts: undefined,
    steps: undefined,
  }
  // Every other drawing call is irrelevant to the roof.
  const b = new Proxy(builder, { get: (t, key) => (key in t ? t[key] : () => {}) })
  hameetman(b, { base: BASE })
  return boxes
}

const boxes = build()
const modules = boxes.filter((m) => m.color === '#364955' && m.rx === TILT)
const southModules = modules.filter((m) => m.y > BASE + 10)
const northModules = modules.filter((m) => m.y < BASE + 10)

const footprint = (m) => {
  const halfZ = (m.d * Math.cos(m.rx) + m.h * Math.abs(Math.sin(m.rx))) / 2
  return { x0: m.x - m.w / 2, x1: m.x + m.w / 2, z0: m.z - halfZ, z1: m.z + halfZ }
}
const within = (a, r) =>
  a.x0 >= r.x0 - 1e-6 && a.x1 <= r.x1 + 1e-6 && a.z0 >= r.z0 - 0.02 && a.z1 <= r.z1 + 0.02

describe('Hameetman roof solar fields', () => {
  it.each([
    ['south', southModules, SOUTH],
    ['north', northModules, NORTH],
  ])('keeps every %s module inside the observed field', (_, roof, fields) => {
    expect(roof.length).toBeGreaterThan(0)
    for (const m of roof)
      expect(fields.some((field) => within(footprint(m), field))).toBe(true)
  })

  it.each([...SOUTH.map((f) => [f, southModules]), ...NORTH.map((f) => [f, northModules])])(
    'covers the field %o to within a metre of each edge',
    (field, roof) => {
      const inside = roof.map(footprint).filter((a) => within(a, field))
      expect(inside.length).toBeGreaterThan(0)
      expect(Math.min(...inside.map((a) => a.x0)) - field.x0).toBeLessThan(1)
      expect(field.x1 - Math.max(...inside.map((a) => a.x1))).toBeLessThan(1)
      expect(Math.min(...inside.map((a) => a.z0)) - field.z0).toBeLessThan(1)
      expect(field.z1 - Math.max(...inside.map((a) => a.z1))).toBeLessThan(1)
    },
  )

  it('keeps the two western notches and the one-module service gap', () => {
    const rowAt=z=>northModules.filter(m=>Math.abs(m.z-z)<.56).sort((a,b)=>a.x-b.x)
    expect(rowAt(36)).toHaveLength(5)
    expect(rowAt(40.2)).toHaveLength(6)
    expect(rowAt(40.2).some(m=>Math.abs(m.x-122.7)<.3)).toBe(false)
    expect(rowAt(41.3)).toHaveLength(7)
    const stair=northModules.filter(m=>m.x<118.2 && m.z>47)
    expect(stair).toHaveLength(6)
    expect(new Set(stair.map(m=>m.x)).size).toBe(3)
    expect(new Set(stair.map(m=>m.z)).size).toBe(2)
    expect(southModules).toHaveLength(100)
  })

  it('separates neighbouring modules', () => {
    const areas = modules.map(footprint)
    const overlaps = areas.filter((a, i) =>
      areas.slice(i + 1).some((c) => a.x0 < c.x1 && c.x0 < a.x1 && a.z0 < c.z1 && c.z0 < a.z1),
    )
    expect(overlaps).toEqual([])
  })

  it('keeps the module shape, tilt and height above each roof', () => {
    for (const [roof, top] of [[northModules, 9.04], [southModules, 10.69]])
      for (const m of roof) {
        const portrait=m.z>47 && m.x<118.2
        expect([m.h, m.ry, m.rz, m.rx]).toEqual([0.11, 0, 0, TILT])
        expect([m.w,m.d]).toEqual(portrait ? [1.147,1.94] : [1.988,1.09])
        expect(m.y).toBeCloseTo(BASE + top + 0.23)
      }
  })

  it.each([
    [124.63, 39.275, 17.87, 27.45, 9.04],
  ])('preserves the roof volume and cap at x=%f', (x, z, w, d, top) => {
    const at = boxes.filter((m) => m.x === x && m.z === z)
    const volume = at.find((m) => m.w === w && m.d === d)
    expect(volume.y).toBeCloseTo(BASE + (top + 4.05) / 2)
    expect(volume.h).toBeCloseTo(top - 4.05)
    const cap = at.find((m) => m.color === '#adaca5')
    expect(cap.y).toBeCloseTo(BASE + top + 0.03)
    expect([cap.w, cap.h, cap.d]).toEqual([w - 0.38, 0.08, d - 0.38])
  })
})

it('two low rails under each row connect the panel bottoms to the lid',()=>{
  const rails=boxes.filter(m=>m.w>1.5 && m.h<.22 && m.d<.22)
  for(const m of modules) {
    const supports=rails.filter(a=>{
      const dz=a.z-m.z
      const bottom=m.y-dz*Math.tan(m.rx)-m.h*.5/Math.cos(m.rx)
      return Math.abs(a.x-m.x)<a.w/2 && Math.abs(dz)<m.d/2 &&
        a.y+a.h/2>=bottom-.005 && a.y+a.h/2<bottom+.055 &&
        a.y-a.h/2<=m.y-.23+.07
    })
    expect(supports.some(a=>a.z<m.z-.3*m.d)).toBe(true)
    expect(supports.some(a=>a.z>m.z+.3*m.d)).toBe(true)
  }
})

const building = structuredClone(data.buildings.find(o => o.code === '051'))
const ground = grid.elevation
placeBuilding(building,ground)
const at = buildingIndex([building])
const topAt=(x,z)=>Math.max(...boxes.filter(m =>
  Math.abs(x-m.x)<=m.w/2 && Math.abs(z-m.z)<=m.d/2
).map(m => m.y+m.h/2-BASE))

it('fills the entire south volume to the soffit and caps the four strips around the recess',()=>{
  const masses=boxes.filter(m=>m.z>53 && m.y>BASE+6 && m.h>4.5 &&
    Math.abs(m.y-BASE-m.h/2-4.05)<.001)
  // Verify the exposed rim, the full perimeter and the recessed area,
  // including the boundaries a single solid used to cover.
  const rimArea = 33.4*14.88 - 8.3*13.15
  const area = parts=>parts.reduce((sum,m)=>sum+m.w*m.d,0)
  expect(area(masses)).toBeCloseTo(33.4*14.88,4)
  expect(area(masses.filter(m=>Math.abs(m.h-6.64)<.001))).toBeCloseTo(rimArea,4)
  const caps=boxes.filter(m=>m.z>53 && m.color==='#adaca5')
  for(const m of caps) {
    expect(m.y).toBeCloseTo(BASE+10.72,3)
    expect(m.h).toBeCloseTo(.08,3)
  }
  expect(area(caps)).toBeCloseTo((33.4-.38)*(14.88-.38)-(8.3+.38)*(13.15+.38),4)
  for(let x=115.71;x<149.1;x+=.271) for(let z=53.01;z<67.88;z+=.22){
    const part=masses.filter(m=>Math.abs(x-m.x)<m.w/2 && Math.abs(z-m.z)<m.d/2)
    if(part.length!==1) throw Error('roof gap or overlap '+[x,z])
    const low=x>116.5 && x<124.8 && z>53.75 && z<66.9
    const top=part[0].y+part[0].h/2-BASE
    if(Math.abs(top-(low?9.16:10.69))>.0001) throw Error('roof step '+[x,z])
  }
})
it.each([
  [120.55,56.8,11.52],[118.1,63.45,11.5],[118.2,56.5,11.09],
  [123.2,63.25,9.23],[121.7,64.6,9.23],[121.42,60.2,9.23],
  [116.02,63.3,10.76],[121.1,53.4,10.76],[125.6,58,10.76],[119.6,67.43,10.76],
])('at %f, %f the rendered roof, the occupied volume and the flight floor agree', (x,z,h)=>{
  const top=building.base+h
  expect(topAt(x,z)).toBeCloseTo(h,2)
  expect(roofAt(building,x,z)).toBeCloseTo(top,3)
  expect(at(x,z,top-.03)).toBe(building)
  expect(at(x,z,top+.5)).toBeFalsy()
  expect(settledAltitude(at,ground,{x,z,alt:top-ground(x,z)})).toBeCloseTo(top+2-ground(x,z),3)
  expect(building.top).toBeGreaterThanOrEqual(top)
})
it('keeps the solar glass and rail clear of the flight eye including over the stair',()=>{
  for (const m of modules) {
    const edge=m.y-BASE+.5*(m.h*Math.cos(TILT)+m.d*Math.abs(Math.sin(TILT)))
    const top=roofAt(building,m.x,m.z)-building.base
    expect(top).toBeGreaterThanOrEqual(edge)
    expect(top).toBeLessThan(edge+.1)
    expect(at(m.x,m.z,building.base+edge)).toBe(building)
    expect(at(m.x,m.z,building.base+edge+.61)).toBeFalsy()
  }
})
