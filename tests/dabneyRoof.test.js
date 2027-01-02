import { expect, test } from 'vitest'
import * as T from 'three'
import data from '../public/data/campus.json'
import { Batch, structure } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { stepIndex } from '../src/gameplay/stairs'
import { historicFront } from '../src/world/dabney/historicFronts'
import { roofSamples, topSurface } from './roofSamples'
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
  expect(roofAt(o,-3.4,52)).toBe(14.1) // the hall's parapet
  expect(roofAt(o,18.51,52)).toBe(o.base+4.8)
  expect(roofAt(o,4,45.95)).toBe(o.top)
})

test('no floating upper casements, frieze or parapet at the low eaves',()=>{
  for(let i=0;i<batch.count*3;i+=3) {
    const [x,y,z]=batch.p.subarray(i,i+3)
    // The frieze on the hall's courtyard wall stands 30 cm out, to x=-2.95.
    if(x<-2.9 || x>18.51 || z<46 || z>57.13) continue
    const limit=Math.min(.5865*Math.max(z,46.55)-21.01,39.47-.5746*Math.min(z,56.57))
    expect(y,`${x},${z}`).toBeLessThan(limit+.2)
  }
})

test('the hall parapet ends before the drop into the lower flight envelope',()=>{
  expect(survey(-3.18,52).point.y).toBeLessThan(roofAt(o,-3.18,52)+.13)
  expect(survey(-3.28,52).point.y).toBeCloseTo(14.1,2)
})

// LA B23: a 13.68 m deck inside a 14.1 m parapet, two blocks of plant near
// 15.31 m and a tiled slope let into the east side.
const built = roofSamples('040')
built.top = topSurface(built)
const hallSamples = [
  [-16,25,13.68], [-12,20,13.68], [-12,40,15.31], [-8,26,15.31],
  [-18.28,30,14.1], [-10,56.48,14.1], [-3.4,20,14.1], [-3.4,52,14.1], [-5.62,37.5,14.1],
  [-4.2,37.5,12.672], [-3.4,30,12.319], [-5.4,44,13.201],
]
test('the upper hall draws its deck, parapet, plant and red inset at the survey heights',()=>{
  for (const [x,z,y] of hallSamples) {
    expect(built.top(x,z),`${x},${z}`).toBeCloseTo(y,2)
    expect(roofAt(built.o,x,z),`${x},${z}`).toBeCloseTo(y,2)
  }
  expect(built.o.top).toBe(15.31)
})

test('flight heights follow the drawn hall roof',()=>{
  let checked = 0
  for (let x = -18.31; x < -3.4; x += .41) for (let z = 17.17; z < 56.5; z += .47) {
    const y = built.top(x,z), query = roofAt(built.o,x,z)
    expect(y - query, `${x},${z}: ${y} above ${query}`).toBeLessThan(.46)
    // Nor far above it, beyond the width of a parapet.
    expect(query - y, `${x},${z}: ${query} over ${y}`).toBeLessThan(.45)
    if (Math.abs(query - y) < .02) checked++
  }
  expect(checked).toBeGreaterThan(2500)
}, 30000)

test('a flyer can no longer pass through the upper storey',()=>{
  const index = buildingIndex([built.o]), dry=()=>false
  const flying = (x,z,eye) => flightBlocked(index,dry,grid.elevation,x,z,eye)
  expect(flying(-12,25,12.4)).toBeTruthy()
  expect(flying(-12,25,15.2)).toBeFalsy()
  expect(flying(-12,40,16.6)).toBeTruthy()
  expect(flying(-12,40,16.8)).toBeFalsy()
  expect(flying(-4.2,37.5,13.9)).toBeTruthy()
  expect(flying(-4.2,37.5,14.2)).toBeFalsy()
})

test('the west front keeps three rows of windows, spread up the taller wall',()=>{
  const [[x,z],[X,Z]] = built.o.p.slice(3,5)
  const boxes = []
  const b = { box:(...a)=>boxes.push(a), quad(){}, cyl(){}, tread(){}, fine(){}, contacts:{box(){},circle(){}} }
  historicFront(b,built.o,x,z,X,Z,()=>-.73)
  // The panes beside the middle bay. Glazing is the only 4 cm leaf this wide.
  const panes = boxes.filter(a=>a[5]===.04 && a[6]==='#315565' && a[3]>.7 && Math.abs(a[2]-(z+Z)/2)>3)
  const rows = [...new Set(panes.map(a=>(a[1]+.73).toFixed(1)))].map(Number).sort((a,c)=>a-c)
  expect(rows).toHaveLength(3)
  expect(rows[0]).toBeCloseTo(2.4,1)
  expect(rows[1]).toBeCloseTo(7.9,0)
  expect(rows[2]).toBeCloseTo(11.4,0)
  // The top sash stays well under the parapet.
  expect(built.o.base+built.o.h-(-.73+rows[2]+.75)).toBeGreaterThan(1)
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
