import { expect, test } from 'vitest'
import * as T from 'three'
import data from '../public/data/campus.json'
import { Batch, structure } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { stepIndex } from '../src/gameplay/stairs'
import { grid } from './terrainFixture'

const o = structuredClone(data.buildings.find(b=>b.code==='040'))
placeBuilding(o,grid.elevation)
const at = buildingIndex([o])
const batch = new Batch(Object.assign(stepIndex(),{contacts:createContacts(),shrubs:[]}),[])
structure(batch,o,grid.elevation,new Batch(),new T.Scene())
const geometry = new T.BufferGeometry()
geometry.setAttribute('position',new T.BufferAttribute(batch.p.slice(0,batch.count*3),3))
const mesh = new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))
const down = new T.Vector3(0,-1,0)
function survey(x,z) {
  const ray = new T.Raycaster(new T.Vector3(x,22,z),down)
  return ray.intersectObject(mesh)[0]
}

// Independent samples on the two LA B23 fits, relative to the campus datum.
const samples = [[46.65,6.35],[48,7.14],[49.8,8.19],[51,8.9],
  [52.09,9.54],[53,9.02],[54.6,8.10],[56.41,7.06]]
test('Dabney garden roof follows both slopes, with no flat deck or plant over them',()=>{
  for (const x of [-.93,.8,4,9.8,12,15.3,18.34])
    for (const [z,y] of samples) {
      const hit=survey(x,z)
      expect(hit?.point.y,`x=${x}, z=${z}`).toBeCloseTo(y,0)
      expect(Math.abs(hit.point.y-y)).toBeLessThan(.145)
      expect(hit.face.normal.y).toBeGreaterThan(.6)
      const [r,g] = batch.c.subarray(hit.face.a*3,hit.face.a*3+2)
      expect(r).toBeGreaterThan(2.05*g) // selects the tile courses in glazing.js
    }
})

test('the flight envelope tracks both pitches and retains both roof steps',()=>{
  const dry=()=>false
  for (const x of [-1.14,7,18.5])
    for (const [z,y] of samples) {
      const h=roofAt(o,x,z)
      expect(Math.abs(h-y)).toBeLessThan(.12)
      expect(at(x,z,h+.44)).toBe(o)
      expect(at(x,z,h+.46)).toBeUndefined()
      const base=grid.elevation(x,z)
      const alt=settledAltitude(at,grid.elevation,{x,z,alt:3})
      expect(flightBlocked(at,dry,grid.elevation,x,z,base+alt)).toBeFalsy()
    }
  expect(roofAt(o,-1.16,52)).toBe(o.top)
  expect(roofAt(o,18.51,52)).toBe(o.base+4.8)
  expect(roofAt(o,4,45.95)).toBe(o.top)
})

test('no floating upper casements, frieze or parapet at the low eaves',()=>{
  for(let i=0;i<batch.count*3;i+=3) {
    const [x,y,z]=batch.p.subarray(i,i+3)
    if(x<-.99 || x>18.51 || z<46 || z>57.13) continue
    const limit=Math.min(.5865*Math.max(z,46.55)-21.01,39.47-.5746*Math.min(z,56.57))
    expect(y,`${x},${z}`).toBeLessThan(limit+.2)
  }
})

test('the west coping ends before the drop into the lower flight envelope',()=>{
  expect(survey(-1.14,52).point.y).toBeLessThan(roofAt(o,-1.14,52)+.13)
  expect(survey(-1.17,52).point.y).toBeGreaterThanOrEqual(o.base+o.h)
})

test('the ridge roll meets both slopes and has a closed east end',()=>{
  const cast=new T.Raycaster(new T.Vector3(20,9.572,52.095),new T.Vector3(-1,0,0))
  expect(cast.intersectObject(mesh)[0]?.point.x).toBeCloseTo(18.5,3)
  const edges=new Set()
  for(let i=0;i<batch.count*3;i+=3) {
    const [x,y,z]=batch.p.subarray(i,i+3)
    if(x!==18.5 || Math.abs(z-52.095)<.1 || Math.abs(z-52.095)>.14) continue
    const limit=Math.min(.5865*z-21.012,39.473-.5746*z)
    expect(y).toBeLessThan(limit+.015)
    edges.add(Math.sign(z-52.095))
  }
  expect(edges.size).toBe(2)
})
