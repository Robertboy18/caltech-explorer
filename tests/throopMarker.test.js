import { expect, test, vi } from 'vitest'
import * as T from 'three'
import { entranceLetters } from '../src/world/grounds/entranceLetters'
import { gardenDetails } from '../src/world/throop/throopGarden'

function marker() {
  const panels = [], marks = []
  let rock
  gardenDetails({
    contacts: { circle() {} }, steps: { shrubs:[] }, cyl() {}, fine: draw=>draw(),
    shape(g,x,y,z,w,h,d,ink,ry=0,rz=0,rx=0) {
      if (Math.hypot(x-28.59,z-90.45)>.01) return
      rock = new T.Mesh(g, new T.MeshBasicMaterial({side:T.DoubleSide}))
      rock.position.set(x,y,z)
      rock.scale.set(w,h,d)
      rock.rotation.set(rx,ry,rz,'YXZ')
      rock.updateMatrixWorld()
    },
    box(x,y,z,w,h,d,c,ry=0,rz=0,rx=0) {
      if (Math.hypot(x-28.59,z-90.45)>.8 || w<.3) return
      const q = new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
      const point = (u,v,t)=>new T.Vector3(u,v,t).applyQuaternion(q).add(new T.Vector3(x,y,z))
      const normal = new T.Vector3(0,0,1).applyQuaternion(q)
      panels.push({normal,point,w,h,d})
    },
    quad(a,b,c,d) {
      if (Math.hypot(a[0]-28.59,a[2]-90.45)<.78) marks.push([a,b,c,d])
    },
  },()=>0)
  return {rock,panels,marks}
}

test('the granite seats the bronze faces all the way to each corner',()=>{
  const { rock, panels } = marker()
  expect(panels).toHaveLength(2)
  for(const {point,normal,w,h,d} of panels) {
    for(const u of [-1,-.5,0,.5,1]) for(const v of [-1,-.5,0,.5,1]) {
      const front = point(w*u/2,h*v/2,d/2)
      const hit = new T.Raycaster(front.addScaledVector(normal,.5),normal.clone().negate())
        .intersectObject(rock)[0]
      expect(hit?.distance).toBeGreaterThan(.503)
      expect(hit.distance).toBeLessThan(.5+d)
    }
  }
  const p=rock.geometry.attributes.position
  for(let i=0;i<p.count;i++) {
    const a=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(rock.matrixWorld)
    expect(Math.hypot(a.x-28.59,a.z-90.45)).toBeLessThanOrEqual(.68)
    expect(a.y).toBeLessThanOrEqual(1.3)
  }
})

test('one inclined dedication faces south-east and a separate bronze diagram faces north-east',()=>{
  const {panels,marks}=marker()
  const scene=new T.Scene(), rows=[]
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillText(t,u,v){rows.push({t,u,v})}})})})
  try {
    entranceLetters(scene,[],()=>0)
  } finally {vi.unstubAllGlobals()}
  expect(scene.children).toHaveLength(1)
  const title = rows.filter(r=>r.t==='THROOP MEMORIAL GARDEN')
  expect(title).toHaveLength(1)
  const { position:p } = scene.children[0].geometry.attributes
  const corners=[]
  for(let i=0;i<p.count;i++) {
    const v=new T.Vector3().fromBufferAttribute(p,i)
    if(Math.hypot(v.x-28.59,v.z-90.45)<1) corners.push(v)
  }
  expect(corners).toHaveLength(4)
  const front=panels.find(s=>s.normal.z>0)
  for(const p of corners) {
    expect(p.clone().sub(front.point(0,0,front.d/2)).dot(front.normal)).toBeCloseTo(.005,4)
  }
  expect(corners[2].z).toBeLessThan(corners[1].z)
  const map=panels.find(s=>s.normal.z<0)
  const angled = marks.filter(quad=>Math.abs(quad[0][1]-quad[1][1])>.002 &&
    quad.every(v=> Math.abs(new T.Vector3(...v).sub(map.point(0,0,map.d/2)).dot(map.normal))<.02))
  expect(angled.length).toBeGreaterThan(12)
  const inscription=marks.filter(([a,b])=>Math.abs(a[1]-b[1])<.0001 &&
    Math.hypot(b[0]-a[0],b[2]-a[2])<.125 &&
    Math.abs(new T.Vector3(...a).sub(front.point(0,0,front.d/2)).dot(front.normal))<.012)
  expect(inscription.length).toBeGreaterThan(50)
})
