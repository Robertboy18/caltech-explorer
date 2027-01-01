import { afterEach, expect, test, vi } from 'vitest'
import { historicFront } from '../src/world/dabney/historicFronts'
import { dabney } from '../src/interiors/historicRooms'
import { roomKit } from '../src/interiors/roomKit'
import { createContacts } from '../src/gameplay/contacts'
import { gardenFrame } from '../src/world/dabney/dabneyBays'
import { stubRoomCanvas } from './roomCanvas'
import data from '../public/data/campus.json'

afterEach(() => vi.unstubAllGlobals())

test.each([.096,.236])('the arch and jamb returns reach the wall %f m behind the glass',back=>{
  const edges=[], rails=[]
  gardenFrame((x,y,z,w,h,d,c,roll)=>{
    if(roll || h>3 && Math.abs(x)>1.3) edges.push({x,y,z,w,h,d,roll})
    if(y===.93 && Math.abs(x)>1) rails.push({x,w})
  },back)
  expect(edges).toHaveLength(18)
  for(const part of edges) {
    expect(part.z-part.d/2).toBeLessThanOrEqual(-back+.0001)
    expect(part.z+part.d/2).toBeGreaterThan(.05)
  }
  expect(rails).toHaveLength(2)
  for(const {x,w} of rails) expect(Math.abs(x)+w/2).toBeGreaterThan(1.32-.057)
})

test('all brass pulls fasten to the central stile at both ends',()=>{
  const hardware=[]
  let stile
  gardenFrame((x,y,z,w,h,d,c)=>{
    if(c==='#ceab68') hardware.push({x,y,z,w,h,d})
    if(x===0 && h>3 && w<.1) stile={y,z,w,h,d}
  },.096)
  expect(stile).toBeDefined()
  const pulls=hardware.filter(p=>p.h>.25)
  expect(pulls).toHaveLength(2)
  for(const p of pulls)
    for(const y of [p.y-.159,p.y+.159])
      expect(hardware.some(m=>Math.abs(m.y-y)<m.h/2 && Math.abs(m.x-p.x)<m.w/2 &&
        Math.abs(m.x)-m.w/2<stile.w/2 && Math.abs(m.y-stile.y)<stile.h/2 &&
        Math.abs(m.z-stile.z)<(m.d+stile.d)/2 && Math.abs(m.z-p.z)<m.d/2)).toBe(true)
})

function garden() {
  const boxes=[],treads=[],posts=[],panes=[],contacts=createContacts()
  const b={ box:(x,y,z,w,h,d,c,yaw,roll,pitch,glow)=>{
    boxes.push({x,y,z,w,h,d,c})
    if(c==='#315565') panes.push(glow)
  },
    quad(a,b,c,d,finish,m,glow) { if(finish==='#315565') panes.push(glow) },
    cyl:(...a)=>posts.push(a), tread:(...a)=>treads.push(a), contacts }
  const o=data.buildings.find(b=>b.code==='040')
  const [[,z],[x1,z1]]=o.p
  historicFront(b,{...o,base:0},18.5,z,x1,z1,()=>0)
  return {boxes,posts,treads,contacts,panes}
}

test('the same room light reaches the three pairs and all fanlight wedges',()=>{
  const {panes}=garden()
  expect(panes).toHaveLength(3*(16+1))
  expect(new Set(panes).size).toBe(1)
  expect(panes[0]).toBeGreaterThan(0)
  expect(panes[0]).toBeLessThan(.61)
})

function lounge() {
  stubRoomCanvas()
  const kit={...roomKit(40),code:'040',w:5.15,d:9.4,h:8.2,dayPanes:[]}
  const features=dabney(kit)
  return {kit,features}
}

test('Dabney Garden meets three glazed arches at grade without a west-entrance stair or posts',()=>{
  const { boxes,treads,posts,contacts }=garden()
  expect(treads).toEqual([])
  expect(posts.filter(p=>p[3]<.04)).toEqual([])
  for(const x of [5.54,10.25,14.96]) {
    const glazing=boxes.filter(b=>Math.abs(b.x-x)<.01 && b.h>1.6 && b.h<2.9 && b.w>2.35)
    expect(glazing).toHaveLength(1)
    for(const z of [43.8,45,46]) expect(contacts.hits(x,z,.31,0,1.8)).toBe(false)
  }
})

test('each hall arch lines up with its own exterior bay, including the path at x = 10.25',()=>{
  const { kit,features }=lounge()
  const {boxes}=garden()
  try {
    expect(kit.dayPanes).toHaveLength(3)
    for (const p of kit.dayPanes) {
      const worldX=9.52-p.position.z
      const arch=boxes.find(b=>Math.abs(b.x-worldX)<.01 && b.h>1.6 && b.h<2.9 && b.w>2.35)
      expect(arch).toBeDefined()
      expect(p.rotation.y).toBeCloseTo(Math.PI/2)
      expect(kit.blocked(-4,p.position.z)).toBe(false)
      const pos=p.geometry.getAttribute('position')
      const top=x=>Math.max(...Array.from({length:pos.count},(_,i)=>i)
        .filter(i=>Math.abs(pos.getX(i)-x)<.01).map(i=>pos.getY(i)+p.position.y))
      expect(top(0)).toBeCloseTo(4.41)
      expect(top(0)-top(pos.getX(0))).toBeGreaterThan(1.25)
      expect(Math.abs(pos.getX(0))*2).toBeCloseTo(arch.w,1)
    }
    features.light(0)
    const night=kit.dayPanes[0].material.color.r
    features.light(1)
    expect(kit.dayPanes[0].material.color.r).toBeGreaterThan(night)
  } finally { kit.dispose() }
})

test('all three doors share one parallax garden texture and release it on departure',()=>{
  const { kit }=lounge()
  let release
  try {
    const maps=new Set(kit.dayPanes.map(p=>p.material.map))
    expect(maps.size).toBe(1)
    const map=[...maps][0]
    release=vi.spyOn(map,'dispose')
    expect(map.image.width*map.image.height).toBeLessThanOrEqual(384*768)
    for(const p of kit.dayPanes) {
      const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <map_fragment>'}
      p.material.onBeforeCompile(shader)
      expect(shader.vertexShader).toContain('cameraPosition')
      expect(shader.uniforms.courtDepth.value).toBeGreaterThan(6)
    }
  } finally { kit.dispose() }
  expect(release).toHaveBeenCalledTimes(1)
})
