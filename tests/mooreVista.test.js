import { test, expect, afterEach, beforeEach, vi } from 'vitest'
import { Matrix4, Vector3, Raycaster } from 'three'
import { fromCampus } from '../src/world/bechtel/pavilionPlan'
import { campusRoom } from '../src/interiors/campusRooms'
import { stubRoomCanvas } from './roomCanvas'
import { entrySurfaces } from '../src/world/grounds/surfaces'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

function view(fn) {
  const room=campusRoom('014',0)
  try {
    room.scene.updateMatrixWorld()
    const centres = []
    const matrix = new Matrix4()
    room.scene.traverse(o=>{
      if(!o.isInstancedMesh) return
      for(let i=0;i<o.count;i++) {
        o.getMatrixAt(i,matrix)
        const p=matrix.premultiply(o.matrixWorld).elements
        centres.push({x:p[12],y:p[13],z:p[14],h:p[5],name:o.name})
      }
    })
    fn(centres,room.scene)
  } finally { room.dispose() }
}

test('the Moore arcade viewed from the hall follows the same nineteen bays as the outdoor walk', () => {
  view((centres,scene)=>{
    const arch=centres.filter(row=>row.name.startsWith('Moore arch'))
    expect(arch).toHaveLength(19)
    for(let i=0;i<19;i++) {
      const [x,z]=fromCampus(20.1+4*i,-248.25)
      expect(arch.some(o=>Math.hypot(o.x-x,o.z-z)<.025)).toBe(true)
    }
    // The arcade must be open at eye level.
    for(const [u,t] of [[56.1,false],[54.1,true],[58.1,true]]) {
      const p=(z,h)=>{const [x,v]=fromCampus(u,z); return new Vector3(x,h,v)}
      const ray=new Raycaster(p(-250,1.62),p(-248.25,1.62).sub(p(-250,1.62)).normalize(),0,2.5)
      expect(!!ray.intersectObject(scene).length).toBe(t)
    }
  })
})

test('Moore, Annenberg and the rear of the recessed gate close the south skyline', () => {
  view(centres=>{
    for(const [u,v] of [[32.32,-243.59],[79.39,-243.65],[55.88,-227.34],[121.56,-244.76],[61.24,-279.98]]) {
      const [x,z]=fromCampus(u,v)
      expect(centres.some(o=>o.h>2.2 && Math.hypot(o.x-x,o.z-z)<.78),u+','+v).toBe(true)
    }
  })
})

test('both Annenberg approaches have continuous pale paving up to the glazing', () => {
  const fills = []
  const c = new Proxy({}, { get(obj,k) {
    if(k==='fillRect')return (x,z,w,d)=>fills.push({x,z,w,d,tint:obj.fillStyle})
    return obj[k]??(()=>{})
  }})
  entrySurfaces(c,true)
  for (const x of [143.33,154.53,157.8]) for(let z=-257;z<-243.3;z+=.1)
    expect(fills.findLast(p=>Math.abs(x-p.x-p.w/2)<p.w/2 && z>p.z && z<p.z+p.d)?.tint,x+','+z).toBe('#fff9e9')
})

test('a single soffit shades the entire south apron to the straight edge of Moore Walk', () => {
  view((_,scene)=>{
    for(const x of [61.5,66,75,88]) {
      const upwards = z => {
        const [u,v] = fromCampus(x,z)
        return new Raycaster(new Vector3(u,3.6,v),new Vector3(0,1,0),0,.5).intersectObject(scene)
      }
      const hits=upwards(-277.68)
      expect(hits,x.toString()).toHaveLength(1)
      expect(hits[0].point.y).toBeCloseTo(3.87,2)
      expect(upwards(-277.33)).toHaveLength(0)
    }
  })
})

test('the gate has no daylight slit and each pier ends where its arch begins', () => {
  view((centres,scene)=>{
    const p=z=>{const [x,v]=fromCampus(61.91,z); return new Vector3(x,2.65,v)}
    const ray=new Raycaster(p(-281),p(-279).sub(p(-281)).normalize(),0,2)
    expect(ray.intersectObject(scene).length).toBeGreaterThan(0)
    for (const u of [18.1,54.1,58.1,94.1]) {
      const [x,z]=fromCampus(u,-248.25)
      const pier = centres.find(o=>o.h>2 && Math.hypot(o.x-x,o.z-z)<.01)
      expect(pier.y+pier.h/2).toBeCloseTo(2.22,3)
    }
  })
})

test('the ground continues behind the eastern tree row across the south windows', () => {
  view((_,scene)=>{
    for (const [x,z] of [[133,-253],[22,-252],[31,-319]]) {
      const [u,v]=fromCampus(x,z)
      const ray=new Raycaster(new Vector3(u,.01,v),new Vector3(0,-1,0),0,.12)
      expect(ray.intersectObject(scene).some(hit=>!hit.object.material.transparent),x+','+z).toBe(true)
    }
  })
})

test('the hall keeps the three older trunks along the arcade rather than an extra tree in the path', () => {
  view(centres=>{
    for (const [x,z,present] of [[84.73,-252.56,true],[30.06,-256.05,true],[29.31,-252.79,true],[85.16,-254.78,false]]) {
      const [u,v]=fromCampus(x,z)
      expect(centres.some(o=>o.h>2 && Math.hypot(o.x-u,o.z-v)<.024),x+','+z).toBe(present)
    }
  })
})

test('the dining hall outlook includes four clerestory groups and a raised parapet', () => {
  view(centres=>{
    const high=centres.filter(row=>row.y>14 && row.h>1.5 && row.h<2.1)
    for (const x of [46.52,52.75,59,65.23]) {
      const [u,v]=fromCampus(x,-227.45)
      expect(high.filter(o=>Math.hypot(o.x-u,o.z-v)<.4)).toHaveLength(1)
    }
    const [x,z]=fromCampus(56.1,-248.25)
    expect(centres.some(o=>o.y>4.75 && o.y+o.h/2>5.17 && Math.hypot(o.x-x,o.z-z)<.2)).toBe(true)
  })
})
