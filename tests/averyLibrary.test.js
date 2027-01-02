import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Raycaster, Vector3 } from 'three'
import { campusRoom } from '../src/interiors/campusRooms'
import { libraryFrame } from '../src/world/avery/averyThreshold'
import { atRoomExit } from '../src/interiors/roomBoundary'
import { roomPath } from '../src/wayfinding/indoors'
import { stubRoomCanvas } from './roomCanvas'

let room
beforeEach(() => {
  stubRoomCanvas()
  room = campusRoom('099', 1)
})
afterEach(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

test('Avery Library keeps a passage from the glazed door to both ends of the room', () => {
  expect(room.title).toBe('Avery House Library')
  expect(room.exitZone).toEqual([0, expect.any(Number), expect.any(Number)])
  expect(atRoomExit(room, room.spawn)).toBe(false)
  expect(atRoomExit(room, { x: 0, z: 3.32 })).toBe(true)
  expect(atRoomExit(room, { x: 1.41, z: 3.32 })).toBe(false)
  for (const target of [[-4.18, 0], [4.18, 0], [0, -2.84]]) {
    expect(roomPath(room, [room.spawn.x, room.spawn.z], {position: target})).toBeTruthy()
  }
})

test('every seat at the four six-person tables can be selected and vacated', () => {
  expect(room.seating.seats).toHaveLength(24)
  const queue = [[0,0]], seen = new Set(), seats = new Set()
  while (queue.length) {
    const [i,j] = queue.pop()
    if (seen.has(512*i+j)) continue
    seen.add(512*i+j)
    const p = {x:room.spawn.x+i*.117,z:room.spawn.z+j*.117}
    if (room.blocked(p.x,p.z) || atRoomExit(room,p)) continue
    const action = room.seating.action(p)
    if (action && !seats.has(action[2])) {
      action[1]()
      const seat = room.seating.seat
      seats.add(seat)
      expect(room.blocked(seat.x,seat.z)).toBe(true)
      expect(Math.sign(Math.cos(seat.yaw))).toBe(Math.sign(seat.z - Math.sign(seat.z)*1.58))
      room.seating.action(p)[1]()
      expect(room.seating.seat).toBeUndefined()
    }
    queue.push([i-1,j],[i+1,j],[i,j-1],[i,j+1])
  }
  expect(room.seating.seats.filter(s=>!seats.has(s))).toEqual([])
})

test('the library has a continuous daylit court with a bounded set of batches', () => {
  room.light(1,false)
  const panes = []
  let draws=0
  room.scene.traverse(o=>{
    if (!o.isMesh) return
    draws++
    if (o.isInstancedMesh) expect(o.instanceMatrix.array.every(Number.isFinite)).toBe(true)
    if (o.isMesh && o.geometry.type === 'PlaneGeometry' && o.position.z>3.55 && o.material.map)
      panes.push(o)
  })
  expect(panes.length).toBeGreaterThanOrEqual(2)
  expect(new Set(panes.map(p=>p.material.map)).size).toBe(1)
  expect(draws).toBeLessThan(48)
  room.light(0,true)
  for (const p of panes) expect(p.material.color.r).toBeLessThan(.4)
})

test('the north mantel holds a framed, locally drawn study beside the shelves',()=>{
  room.scene.updateMatrixWorld(true)
  const center=new Raycaster(new Vector3(-4,2,0),new Vector3(-1,0,0),0,1.66)
  const face=center.intersectObject(room.scene,true)[0]
  expect(face?.object.material.map?.isCanvasTexture).toBe(true)
  expect(face?.object.geometry.type).toBe('PlaneGeometry')
  expect(face?.object.geometry.parameters.width).toBeLessThan(1)
  expect(face?.point.x).toBeCloseTo(-5.155,2)
})

test('chair rails and wall panels stop at the edge of the library door glass',()=>{
  room.scene.updateMatrixWorld(true)
  for (const x of [-.4,.4]) for (const y of [.53,.94,1.46,1.89]) {
    const ray=new Raycaster(new Vector3(x,y,2.94),new Vector3(0,0,1),0,.85)
    const hit=ray.intersectObject(room.scene,true)[0]
    expect(hit?.object.geometry.type,x+','+y).toBe('PlaneGeometry')
    expect(hit?.object.material.map?.isTexture).toBe(true)
  }
})

test('the retractable screen housing clears the top corners of both side frames',()=>{
  room.scene.updateMatrixWorld(true)
  for(const x of [-4.65,4.65]){
    const ray=new Raycaster(new Vector3(x,2.48,3.51),new Vector3(0,1,0),0,.44)
    expect(ray.intersectObject(room.scene,true).length,String(x)).toBe(0)
  }
})

test('all the pull mounts span the glass and handles on either side of the entry',()=>{
  const bars=[]
  libraryFrame((...p)=>bars.push(p))
  const mounts=bars.filter(([,y,,h,r])=>y>.9 && y<1.4 && h<.05 && r>.1)
  expect(mounts).toHaveLength(4)
  for(const [x,y,,,r,d] of mounts){
    const handle=bars.find(([u,v,,h,z])=>u===x && z>r && y>=v-h/2 && y<=v+h/2)
    expect(r+d/2).toBeGreaterThan(handle[4]-handle[5]/2)
    expect(r-d/2).toBeLessThanOrEqual(.068)
  }
})

test('door and sidelights project the same near arcade, table row and far wall at distinct depths',()=>{
  const panes=[]
  room.scene.traverse(p=>{
    if(p.isMesh && p.geometry.type==='PlaneGeometry' && p.position.z>3.55 && p.material.map)
      panes.push(p)
  })
  expect(panes).toHaveLength(4)
  for(const pane of panes){
    const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <map_fragment>'}
    pane.material.onBeforeCompile(shader)
    expect(shader.uniforms.courtDepth.value).toBeCloseTo(25.6,0)
    expect(shader.fragmentShader).toContain('portico')
    expect(shader.fragmentShader).toContain('terrace')
    expect(pane.material.map.image.width*pane.material.map.image.height).toBeLessThan(690000)
  }
})

test('the courtyard cools at dusk as a faint reflection appears across all four lights',()=>{
  const panes=[]
  room.scene.traverse(p=>{
    if(p.isMesh && p.geometry.type==='PlaneGeometry' && p.position.z>3.55 && p.material.map)
      panes.push(p)
  })
  expect(panes).toHaveLength(4)
  room.light(0,false)
  for(const p of panes) {
    expect(p.material.color.r).toBeLessThan(.055)
    expect(p.material.color.b).toBeGreaterThan(p.material.color.r)
  }
  room.light(.5,false)
  for(const p of panes) expect(p.material.color.r).toBeGreaterThan(.35)
  room.light(1,false)
  for(const p of panes) expect(p.material.color.toArray()).toEqual([1,1,1])
})

test('the four reflections reuse the exterior projection even across room disposal',()=>{
  function maps(){
    const textures=[]
    room.scene.traverse(p=>{
      if(!p.material?.defines?.AVERY_COURT) return
      const s={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <map_fragment>'}
      p.material.onBeforeCompile(s)
      expect(s.fragmentShader).toContain('libraryView(')
      textures.push(s.uniforms.libraryScene.value)
    })
    expect(textures).toHaveLength(4)
    expect(new Set(textures).size).toBe(1)
    return textures[0]
  }
  const atlas=maps(), disposed=vi.fn()
  expect(atlas.image.width*atlas.image.height).toBeLessThanOrEqual(768*576)
  expect(atlas.flipY).toBe(false)
  atlas.addEventListener('dispose',disposed)
  room.dispose()
  room=campusRoom('099',1)
  expect(maps()).toBe(atlas)
  expect(disposed).not.toHaveBeenCalled()
  atlas.removeEventListener('dispose',disposed)
})

test('both uprights meet the curved back of every chair',()=>{
  room.scene.updateMatrixWorld(true)
  for (const {x,z,yaw} of room.seating.seats) for (const side of [-1,1]) {
    const s=Math.sign(Math.cos(yaw))
    // Cast out from the seat to the upright and back from behind to the shell.
    const depth=(start,dir,name)=>{
      const ray=new Raycaster(new Vector3(x+side*.18,.613,z+s*start),new Vector3(0,0,s*dir),0,.32)
      return ray.intersectObject(room.scene,true).find(hit=>hit.object.name===name)?.distance
    }
    const upright=depth(0,1,'box metal')
    const back=depth(.32,-1,'Meeting chair matte')
    expect(upright+back,x+','+z).toBeLessThan(.32)
  }
})
