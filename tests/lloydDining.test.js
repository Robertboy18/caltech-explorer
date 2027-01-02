import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Matrix4, Raycaster, Vector3 } from 'three'
import { stubRoomCanvas } from './roomCanvas'
import { atRoomExit } from '../src/interiors/roomBoundary'
import { roomPath } from '../src/wayfinding/indoors'
import { interior } from '../src/interiors/interiors'
import { parseView } from '../src/app/viewPose'
import { additionalSpaces } from '../src/evidence/spaces'

let room
beforeEach(() => {
  stubRoomCanvas()
  room=interior({code:'054',level:1})
  room.scene.updateMatrixWorld(true)
})
afterEach(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

test('the dining hall is independently addressable without replacing billiards',()=>{
  expect(room.title).toMatch(/Lloyd.*dining/i)
  expect(additionalSpaces('054')[0]).toMatchObject({
    key:'054-1',view:'#inside-054-1',evidence:expect.stringMatching(/estimated/),
  })
  expect(parseView('#room=054-1,main,1.45,1.66,0,0')).toMatchObject({room:'054-1'})
  const billiards=interior({code:'054'})
  expect(billiards.title).toBe('Lloyd billiards room')
  billiards.dispose()
})

const trace=(x,y,z,a,b,c)=>new Raycaster(new Vector3(x,y,z),new Vector3(a,b,c),.01,14)
  .intersectObject(room.scene,true)

test('three pairs of tables have a continuous walkable aisle on each side and usable chairs',()=>{
  const {seats}=room.seating, start=[room.spawn.x,room.spawn.z]
  expect(atRoomExit(room,room.spawn)).toBe(false)
  expect(seats).toHaveLength(48)
  for (const x of [-4.71,-1.61,1.61,4.71]) {
    for(let i=-15;i<=15;i++) expect(room.blocked(x,i/5),[x,i/5].join()).toBe(false)
    expect(roomPath(room,start,{position:[x,-3.1]})).toBeTruthy()
  }
  for (const seat of seats) {
    const {x,y,z,yaw}=seat, dx=Math.sin(yaw)
    expect(Math.abs(dx)).toBeCloseTo(1)
    const here={x:x-dx*.652,z}
    expect(room.blocked(here.x,z)).toBe(false)
    expect(room.seating.action(here)?.[2]).toBe(seat)
    expect(room.blocked(x+dx*.85,z)).toBe(true)
    const top=trace(x+dx*.85,y,z,0,-1,0)[0]
    expect(top.point.y).toBeGreaterThan(.72)
    expect(top.point.y).toBeLessThan(.8)
    const next=trace(x,y,z,dx,0,0)[0]
    expect(next.distance).toBeGreaterThan(1.6)
  }
  for(const position of [[.2,-4.74],[3.08,-3.7],[-4.01,-4.04],[4.16,4.45]]) {
    expect(roomPath(room,start,{position}),String(position)).toBeTruthy()
  }
  for(const point of [[1.71,-4.05],[2.74,-3.7],[-2,-6.11],[4.98,4.4],[4.16,-5.84]]) {
    expect(room.blocked(...point),String(point)).toBe(true)
  }
})

test('daylight breaks the mural into four bays and all five panes share one released map',()=>{
  room.light(1,false)
  const panes=[]
  for (let i=-2;i<=2;i++) {
    const glass=trace(4.69,1.45,3.075*i,1,0,0)[0].object
    expect(glass.material.map?.isCanvasTexture).toBe(true)
    expect(glass.material.color.r).toBeCloseTo(1)
    panes.push(glass)
  }
  expect(new Set(panes.map(p=>p.material.map)).size).toBe(1)
  room.light(0,true)
  expect(panes.every(p=>p.material.color.r<.11)).toBe(true)
  for (const z of [-4.6,-1.54,1.54,4.6]) {
    expect(trace(4.52,2.47,z,1,0,0)[0].object.name).toBe('Lloyd mural')
  }
  const release=vi.fn()
  panes[0].material.map.addEventListener('dispose',release)
  room.dispose()
  room=undefined
  expect(release).toHaveBeenCalledTimes(1)
})

test('a level walk can span the counter, but cannot enter any of the appliances',()=>{
  for(const x of [-4.2,-3.4,-2.05,-1.62,-1,0,1,1.76]) {
    expect(room.blocked(x,-5.985),String(x)).toBe(true)
    expect(room.blocked(x,-4.42),String(x)).toBe(x>0.5)
  }
  expect(room.blocked(1.4,-5.985)).toBe(true)
  expect(room.blocked(-2.05,-4.05)).toBe(false)
  expect(room.blocked(4.15,4.49)).toBe(false)
  expect(room.blocksLabel(1.18,-5.985,1.7)).toBe(false)
  expect(room.blocksLabel(4.97,4.64,1.7)).toBe(true)
})

test('three stacks of plates sit on the trays without floating',()=>{
  const plates=room.scene.getObjectByName('drum matte')
  const matrix=new Matrix4(), top=new Map()
  for(let i=0;i<plates.count;i++) {
    plates.getMatrixAt(i,matrix)
    const [x,y,z]=matrix.elements.slice(12)
    const support=top.get(x)??trace(x,1.45,z,0,-1,0)
      .find(hit=>hit.object!==plates).point.y
    expect(y-.0105).toBeCloseTo(support,4)
    top.set(x,y+.0105)
  }
  expect(top.size).toBe(3)
  for(const y of top.values()) expect(y).toBeCloseTo(1.1005,4)
})

test('the curved chair back is one padded shell without an intersecting flat panel',()=>{
  const seat=room.seating.seats[0], dx=Math.sin(seat.yaw)
  for(const z of [-.13,0,.13]) {
    const hit=trace(seat.x-.42*dx,.7,seat.z+z,dx,0,0)[0]
    expect(hit.object.name).toBe('Banquet cushion matte')
    expect(hit.distance).toBeGreaterThan(.12)
    expect(hit.distance).toBeLessThan(.21)
  }
})

test('the suspended gong is a solid and the room keeps fittings in shared batches',()=>{
  const disc=trace(1.71,1.12,-3.07,0,0,-1)[0]
  expect(disc.object.name).toMatch(/drum metal/)
  expect(disc.distance).toBeGreaterThan(.78)
  expect(disc.distance).toBeLessThan(1.12)
  // The outer lip is round at arm's length. The bronze well crowns in
  // the middle, then recesses between the hammered ridge and the rim.
  const distances=[]
  for(let i=0;i<44;i++) {
    const a=i*Math.PI/22
    const edge=trace(1.71+.617*Math.cos(a),1.11+.617*Math.sin(a),-3.12,0,0,-1)[0]
    expect(edge.object.uuid).toBe(disc.object.uuid)
    distances.push(edge.distance)
  }
  expect(Math.max(...distances)-Math.min(...distances)).toBeLessThan(.015)
  expect(trace(1.935,1.11,-3.07,0,0,-1)[0].distance-disc.distance).toBeGreaterThan(.026)
  let draws=0, triangles=0
  room.scene.traverse(o=>{
    if(!o.isMesh || !o.visible) return
    draws++
    triangles+=(o.geometry.index?.count ?? o.geometry.attributes.position.count)/3*(o.count??1)
  })
  expect(draws).toBeLessThan(25)
  expect(triangles).toBeLessThan(24000)
})
