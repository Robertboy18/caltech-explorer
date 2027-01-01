import { expect, test } from 'vitest'
import source from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, occupied, obscured, roofAt, inside } from '../src/gameplay/geo'
import { flightRoofs } from '../src/world/galcit/flightRoofs'
import { panelBanks } from '../src/world/kit/roofDetails'
import { oliveLabFace } from '../src/world/galcit/oliveLabs'

function site(code) {
  const b = structuredClone(source.buildings.find(o => o.code === code))
  placeBuilding(b, grid.elevation)
  return b
}
const labs = ['045','046','050'].map(site)
const [guggenheim, karman, firestone] = labs

test('the flight labs keep separate roof fields, parapets and raised plant', () => {
  for (const [o, x, z, y] of [
    [guggenheim, 90,112,11.2], [guggenheim, 63,116,14.7],
    [guggenheim, 96.8,130,6.1], [guggenheim, 76,132,.98], [guggenheim, 89,131,6.1], [guggenheim, 88,126,10.06],
    [karman, 39,136,11.2], [karman, 45,135,14.89], [karman, 45,144,16.36],
    [firestone, 116,111.5,11.23], [firestone, 117,117,18.97], [firestone, 128,117,14.93],
    [firestone, 116,109.32,13.0], [guggenheim, 66,109.32,12.2],
  ]) {
    const point = [o.code,x,z].join('/')
    expect(roofAt(o,x,z),point).toBeCloseTo(y,1)
    expect(o.top,point).toBeGreaterThanOrEqual(y-.01)
    expect(occupied([o],x,z,y-.01),point).toBe(o)
    expect(occupied([o],x,z,y+.49),point).toBeFalsy()
  }
})

test('roof rings partition the mapped plan and clear the rear wing for low flight', () => {
  for (const o of labs) {
    const [l,t,r,d] = o.bounds
    let missed=0, overlaps=0
    for (let x=l-.45; x<r+.3; x+=.23) for (let z=t-.5; z<d+.31; z+=.27) {
      const n=o.lab.fields.filter(({ring})=>inside(ring,x,z)).length
      if (n>1) overlaps++
      if (inside(o.p,x,z)!==Boolean(n)) missed++
    }
    expect({missed,overlaps}).toEqual({missed:0,overlaps:0})
  }
  const at=buildingIndex(labs)
  expect(at(76,136,3)).toBeFalsy()
  expect(at(86,132,3)).toBe(guggenheim)
  expect(at(76,123,3)).toBe(guggenheim)
})

test('the rear wing has no unsupported rows of upper glazing', () => {
  for (const [i,limit] of [[5,1.7],[6,1.7],[8,1.7],[11,6.3],[12,6.3],[13,6.3]]) {
    const o = guggenheim, [x,z]=o.p[i], [u,v]=o.p[i+1], tops=[]
    const plane=(_x,y,_w,h)=>tops.push(o.base+y+h)
    const box=(_x,y,_w,h)=>tops.push(o.base+y+h/2)
    expect(oliveLabFace(o,i,Math.hypot(u-x,v-z),plane,box)).toBe(true)
    expect(tops.length).toBeGreaterThan(0)
    expect(Math.max(...tops)).toBeLessThanOrEqual(limit+.1)
  }
})

test('the east racks follow the roof datum without crossing the large housings', () => {
  const panels=panelBanks(firestone)
  expect(panels.length).toBeGreaterThan(8)
  for (const p of panels) {
    expect(p.y).toBeCloseTo(11.23,1)
    expect(p.x-p.w/2).toBeGreaterThanOrEqual(132)
    expect(p.x+p.w/2).toBeLessThan(148.7)
    expect(roofAt(firestone,p.x,p.z)).toBeGreaterThan(p.y+.3)
  }
})

test('a raised corner masks a landmark even when the mid-ray misses the housing', () => {
  const at=buildingIndex(labs)
  const visible=y=>!obscured(at,{x:104,y,z:117},{x:155,y,z:117})
  expect(visible(18.2)).toBe(false)
  expect(visible(19.8)).toBe(true)
  expect(obscured(at,{x:68,y:3,z:136},{x:83,y:3,z:136})).toBe(false)
})

test('the emitted decks under the roof housings match the survey, including rear setbacks', () => {
  const emitted = new Map()
  for (const o of labs) {
    const triangles=[], boxes=[]
    const vertices=[]
    flightRoofs({
      fine(){}, quad(){},
      box(x,y,z,w,h,d){ boxes.push({x,y,z,w,h,d}) },
      vertex(x,y,z){
        vertices.push([x,z])
        if (vertices.length===3) triangles.push({y,triangle:vertices.splice(0)})
      },
    },o)
    emitted.set(o,{triangles,boxes})
  }
  for (const [o,x,z,deck,peak] of [
    [guggenheim,88,126,6.1,10.06], [guggenheim,95,131,6.1,6.1],
    [guggenheim,88,124.57,6.1,12.2], [guggenheim,60.5,115.5,11.2,15.71],
    [guggenheim,81.5,122.54,11.2,15.71], [karman,54.5,136.2,11.2,15.55],
    [firestone,142.61,118.69,11.23,12.76], [firestone,117,117,11.23,18.97],
  ]) {
    const {triangles,boxes}=emitted.get(o)
    const decks=triangles.filter(({triangle})=>inside(triangle,x,z)).map(t=>t.y)
    expect([...new Set(decks)],String([x,z])).toEqual([deck])
    expect(roofAt(o,x,z),String([x,z])).toBeCloseTo(peak,1)
    if (peak>deck && (x!==88||z!==124.57)) {
      const height=boxes.filter(q=>Math.abs(q.x-x)<q.w/2&&Math.abs(q.z-z)<q.d/2).map(q=>q.y+q.h/2)
      expect(Math.max(...height)).toBeCloseTo(peak,1)
    }
  }
})
