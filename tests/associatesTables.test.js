import { expect, test, vi } from 'vitest'
import { CylinderGeometry, Scene, Vector3 } from 'three'
import { cylinderLOD } from '../src/engine/packedGeometry'
import { finishTable } from '../src/materials/finishTable'
import { tileMesh } from '../src/engine/distance'
import { stubRoomCanvas } from './roomCanvas'
import { Batch } from '../src/engine/build'
import { stepIndex } from '../src/gameplay/stairs'
import { createContacts } from '../src/gameplay/contacts'
import { patioChair } from '../src/world/catalina/catalinaPatio'
import { grid } from './terrainFixture'
import { associatesCourt, associatesTrees } from '../src/world/grounds/associates'
import { tables, gardenTables } from '../src/world/grounds/gardenTables'

function scene() {
  const contacts=createContacts(), chairs=[]
  const b=new Batch({...stepIndex(),contacts,bench(x,z,y,w,d,yaw,chair=false,lip=.05) {
    const seat={x,z,y,w,d,yaw}
    if(chair)chairs.push(seat)
    contacts.box(x,z,w,d,yaw,y-.65,y+lip,seat)
  }},[])
  const ground=Object.assign((x,z)=>grid.elevation(x,z),{contacts,chairs})
  associatesCourt(b,ground)
  const start=b.count
  gardenTables(b,ground)
  const trees=[[2.91,15.08],[2.84,8.39],[1,7],[14,8],[21,9],[20.57,12.08]]
  associatesTrees(trees,()=>{})
  return {ground,contacts,chairs,trees,triangles:(b.count-start)/3}
}

test('sixteen individual chair positions have a walk-up, a seat and a view across their own table',()=>{
  const {ground,contacts,chairs,trees}=scene()
  expect(chairs).toHaveLength(16)
  for(const seat of chairs) {
    const {x,z,y,yaw}=seat
    const front=Math.sin(yaw), side=Math.cos(yaw)
    const point={x:x-front*.94,z:z-side*.94}
    for(const [u,v] of trees) expect(Math.hypot(point.x-u,point.z-v)).toBeGreaterThan(.85)
    expect(contacts.hits(point.x,point.z,.25,y-.41,y+1.2)).toBe(false)
    expect(patioChair(ground,point,1.65)).toBe(seat)
    expect(contacts.hits(x,z,.18,y-.2,y+.12)).toBe(true)
    expect(Math.min(...tables.map(([u,v])=>Math.hypot(x+.94*front-u,z+.94*side-v)))).toBeLessThan(.17)
    expect(y-ground(x,z)).toBeCloseTo(.46,3)
  }
})

test('each canopy is folded over a solid tabletop, keeping the route and gate clear',()=>{
  const {ground,contacts,triangles}=scene()
  for(const [x,z] of tables) {
    const y=ground(x,z)
    expect(contacts.hits(x,z,.08,y+.72,y+.82)).toBe(true)
    expect(contacts.hits(x,z,.05,y+1.5,y+2.1)).toBe(true)
    expect(contacts.hits(x+.58,z,.05,y+1.5,y+2.1)).toBe(false)
  }
  for (let z=3.45;z<18;z+=.1)
    expect(contacts.hits(12.1,z,.88,-.18,1.48)).toBe(false)
  for (let x=0;x<25;x+=.1)
    expect(contacts.hits(x,3.47,.89,-.15,1.48)).toBe(false)
  expect(triangles).toBeLessThan(3700)
})

test('planters flank the lounge without closing any of the three arch axes',()=>{
  const {contacts}=scene()
  for (const x of [7.9,12.6]) expect(contacts.hits(x,45.68,.16,-.58,-.35)).toBe(true)
  for (const x of [5.54,10.25,14.96]) expect(contacts.hits(x,45.38,.7,-.6,1.42)).toBe(false)
})

test('every plank touches two load-bearing rails that span the table legs',()=>{
  const parts=[]
  const b=new Batch({contacts:createContacts(),bench(){}},[])
  const box=b.box.bind(b)
  b.box=(x,y,z,w,h,d,...more)=>{
    parts.push({x,y,z,w,h,d})
    box(x,y,z,w,h,d,...more)
  }
  gardenTables(b,()=>0)
  for(const [x,z,a] of tables) {
    const c=Math.cos(a),s=Math.sin(a)
    const near=parts.filter(p=>Math.hypot(x-p.x,z-p.z)<.79).map(p=>({
      ...p,u:(p.x-x)*c-(p.z-z)*s,v:(p.x-x)*s+(p.z-z)*c,
    }))
    const touches=(p,r)=>Math.abs(p.u-r.u)<(p.w+r.w)/2 &&
      Math.abs(p.v-r.v)<(p.d+r.d)/2 && Math.abs(p.y-r.y)<(p.h+r.h)/2+.0001
    const boards=near.filter(p=>p.w>1.4 && p.d<.13)
    const rails=near.filter(p=>p.d>.66 && p.h>.05)
    const legs=near.filter(p=>p.w===.061 && p.h>.6 && p.d===.061)
    expect(boards).toHaveLength(7)
    expect(rails).toHaveLength(2)
    expect(legs).toHaveLength(4)
    for(const rail of rails) expect(legs.filter(p=>touches(p,rail))).toHaveLength(2)
    for(const leg of legs) expect(rails.filter(r=>touches(leg,r))).toHaveLength(1)
    for(const p of boards) for (const rail of rails) {
      expect(touches(p,rail)).toBe(true)
      expect(Math.abs(p.y-p.h/2-rail.y-rail.h/2)).toBeLessThan(.012)
    }
  }
})

test('distant decor leaves only grounded pots after dropping the stems and parasol poles',()=>{
  stubRoomCanvas()
  try {
    const b=new Batch({contacts:createContacts(),bench(){}},[])
    b.posts=[]
    gardenTables(b,grid.elevation)
    const scene=new Scene()
    tileMesh(scene,b.mesh(finishTable()),86,b.posts,cylinderLOD(new CylinderGeometry(1,1,1,24)))
    const levels=(height,maximum)=>{
      const heights=[]
      for(const m of scene.children){
        m.userData.range?.(new Vector3(5,height,30),!maximum,maximum,maximum?'maximum':'performance')
        const {attributes:{position},index,drawRange:{start,count}}=m.geometry
        for(let i=start;i<Math.min(index.count,start+count);i++){
          const v=index.getX(i)
          heights.push(position.getY(v)-grid.elevation(position.getX(v),position.getZ(v)))
        }
      }
      return heights
    }
    const far=levels(700,false)
    expect(Math.max(...far)).toBeLessThan(.6)
    expect(Math.max(...far)).toBeGreaterThan(.4)
    expect(far.length/3).toBeLessThan(185)
    expect(levels(700,true)).toEqual(far)
    const near=levels(156,true)
    expect(near.length).toBe(b.count)
    expect(Math.max(...near)).toBeGreaterThan(2.25)
  } finally {
    vi.unstubAllGlobals()
  }
})
