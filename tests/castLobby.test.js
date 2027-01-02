import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Raycaster, Vector3 } from 'three'
import { stubRoomCanvas } from './roomCanvas'
import { atRoomExit } from '../src/interiors/roomBoundary'
import { roomPath } from '../src/wayfinding/indoors'
import { interior } from '../src/interiors/interiors'
import { parseView } from '../src/app/viewPose'
import { additionalSpaces } from '../src/evidence/spaces'

let room
beforeEach(() => {
  stubRoomCanvas()
  room = interior({code:'046',level:1})
  room.scene.updateMatrixWorld(true)
})
afterEach(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

test('the observation visit has its own link without replacing the lecture hall', () => {
  const lecture = interior({code:'046'})
  expect(lecture.title).toBe('Von Kármán lecture hall')
  expect(lecture.seating.seats.length).toBeGreaterThan(20)
  lecture.dispose()
  expect(room.title).toBe('CAST · Aerodrome lobby')
  expect(additionalSpaces('046')).toContainEqual(expect.objectContaining({
    key:'046-1',view:'#inside-046-1',evidence:expect.stringMatching(/estimated/),
  }))
  expect(parseView('#room=046-1,main,2.74,-3.04,1.57,0')).toMatchObject({room:'046-1'})
})

test('the stair landing connects to the display, donor wall, fan wall and workshop glass',()=>{
  const start=[room.spawn.x,room.spawn.z]
  expect(atRoomExit(room, room.spawn)).toBe(false)
  for(const position of [[-.08,1.9],[-.03,-3.4],[3.94,-3.25],[4.02,2.85],[-4.04,4.28]]) {
    expect(roomPath(room,start,{position}),String(position)).toBeTruthy()
  }
  expect(atRoomExit(room,{x:-4.4,z:4.18})).toBe(true)
  expect(atRoomExit(room,{x:0,z:5.43})).toBe(false)
  for(const position of [[-1.96,2.1],[-3.66,-1.01],[1.52,-4.11],[4.77,-3.5],[5.3,2.8],[8.2,-2.5]]) {
    expect(room.blocked(...position),String(position)).toBe(true)
  }
})

test('the full fan panel is visible through a single sheet of glass from the lobby',()=>{
  for(const [z,y] of [[-3.74,1.6],[-3.52,2.3],[-4.3,1.1]]) {
    const ray = new Raycaster(new Vector3(3.94,y,z),new Vector3(1,0,0),.01,10)
    const hits=ray.intersectObject(room.scene,true)
    const face=hits.find(h=>h.object.name==='CAST fan array')
    expect(face,[z,y].join()).toBeDefined()
    expect(face.object.geometry.parameters.width).toBeCloseTo(3.048)
    expect(face.object.geometry.parameters.height).toBeCloseTo(3.048)
    const prior=hits.filter(h=>h.distance < face.distance-.005)
    expect(prior).toHaveLength(1)
    expect(prior[0].object.material.transparent).toBe(true)
  }
})

test('the four lounge stools can be reached from the landing, used and vacated',()=>{
  expect(room.seating.seats).toHaveLength(4)
  const reached=new Set()
  for(let i=0;i<23;i++) for(let j=0;j<48;j++){
    const p={x:i/5,z:j/5-5}
    if(room.blocked(p.x,p.z)) continue
    const option=room.seating.action(p)
    if (!option) continue
    option[1]()
    const seat=room.seating.seat
    if (!reached.has(seat)) {
      expect(roomPath(room,[room.spawn.x,room.spawn.z],{position:[i/5,j/5-5]})).toBeTruthy()
      reached.add(seat)
    }
    room.seating.stand()
  }
  expect([...reached].filter(Boolean)).toHaveLength(4)
})

test('the tall bay shares materials and releases its maps on each visit',()=>{
  const maps=new Set(), meshes=[]
  room.light(1,false)
  room.scene.traverse(m=>{
    if (!m.isMesh) return
    meshes.push(m)
    if(m.material.map?.isCanvasTexture) maps.add(m.material.map)
  })
  expect(meshes.length).toBeLessThan(39)
  expect(meshes.filter(m=>m.isReflector).length).toBeLessThanOrEqual(1)
  expect(maps.size).toBeGreaterThan(2)
  const released=new Set()
  for(const map of maps) map.addEventListener('dispose',()=>released.add(map))
  room.light(.04,true)
  room.dispose()
  expect(released.size).toBe(maps.size)
  room=undefined
})

function trace(x,y,z,dx,dy,dz,far) {
  return new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,dz),0,far).intersectObject(room.scene,true)
}

test('stair posts pass into their treads instead of stopping in mid-air',()=>{
  for(const s of [-1,1]) for(let i=0;i<5;i++){
    const x=-4.85-.185-.561*i, z=4.167+s*1.008
    // Find the tread beside the post. Lower posts are entirely below
    // the landing, so a ray along the centre would hit the post top.
    const y=trace(x,0,z-s*.08,0,-1,0,2)[0]?.point.y
    expect(y).toBeCloseTo(-.1215-.314*i,3)
    expect(trace(x-.046,y+.016,z,1,0,0,.057).length).toBeGreaterThan(0)
  }
  for (const s of [-1,1]) {
    expect(trace(-4.946,-.108,4.167+s*1.008,1,0,0,.06).length).toBeGreaterThan(0)
  }
})

test('court and workshop pulls are fixed through the glass',()=>{
  for(const s of [-1,1]){
    for(const y of [.856,1.458]) {
      const z=-3.09+s*.099
      expect(trace(4.83,y,z-.08,0,0,1,.1).length).toBeGreaterThan(0)
    }
    expect(trace(4.826,1.06,4.64+s*.078-.042,0,0,1,.022).length).toBeGreaterThan(0)
  }
})

test('the frosted brand spans glazing looking through to the workshop',()=>{
  const brand=room.scene.getObjectByName('CAST lettering')
  expect(brand?.material.transparent).toBe(true)
  expect(brand.geometry.parameters.width).toBeGreaterThan(2)
  const cross=trace(4.12,1.545,1.518,1,0,0,2.38)
  expect(cross.filter(h=>!h.object.material.transparent)).toHaveLength(0)
  expect(cross.some(h=>h.object.material.name==='glass')).toBe(true)
})

test('the workshop crossbeams meet their lights and the ceiling, with no doubled rails',()=>{
  expect(trace(5.79,4.168,4.73,1,0,0,.48).length).toBeGreaterThan(0)
  expect(trace(5.79,3.79,4.73,1,0,0,.48).length).toBeGreaterThan(0)
  const hits=trace(6.8,3.427,5.53,0,-1,0,.246)
  expect(hits).toHaveLength(1)
})

test('workshop glass meets the mullion, head and sill without daylight',()=>{
  for(const y of [.064,1.71,2.7]) for (let z=2.17;z<2.26;z+=.005)
    expect(trace(4.31,y,z,1,0,0,.73).length,y+','+z).toBeGreaterThan(0)
})

test('the viewing bay has an unbroken threshold across the floor joint',()=>{
  for(const z of [-3.51,.63,1,1.86]) for(const x of [4.856,4.88,4.902]) {
    const hits=trace(x,.6,z,0,-1,0,.63).filter(h=>!h.object.material.transparent)
    expect(hits.length,[x,z].join()).toBeGreaterThan(0)
  }
})

test('trim follows the radial profile of the upper windows across the bay',()=>{
  const z=-8.21+.69+1.96*2
  for(let i=0;i<96;i++) {
    const t=(i+.5)*Math.PI/96
    const trim=trace(19.81,10.097+.726*Math.sin(t),z+.726*Math.cos(t),1,0,0,.36)
    expect(trim.length,String(t)).toBeGreaterThan(0)
    expect(trim[0].distance,String(t)).toBeCloseTo(.1555,3)
  }
})

test('the west panes face the canopy, dim at night and share one view texture',()=>{
  const maps=new Set()
  room.light(1,false)
  for (const z of [-3.657,-1.357,.943,3.83]) {
    const pane=trace(-4.32,1.52,z,-1,0,0,5).find(h=>h.object.material.map?.isCanvasTexture)
    expect(pane,z.toString()).toBeDefined()
    expect(pane.object.material.color.r).toBeGreaterThan(.95)
    maps.add(pane.object.material.map)
    room.light(.01,false)
    expect(pane.object.material.color.r).toBeLessThan(.2)
    room.light(1,false)
  }
  expect(maps.size).toBe(1)
})

test('the closed lift by the stair is a landmark, with no implied floor or exit',()=>{
  for (const x of [-3.44,-2.89]) {
    const door=trace(x,1.27,4.42,0,0,1,2)[0]
    expect(door.object.material.name).toBe('metal')
    expect(atRoomExit(room,{x,z:5.38})).toBe(false)
  }
})
