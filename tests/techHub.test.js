import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Matrix4, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import { interior } from '../src/interiors/interiors'
import { atRoomExit } from '../src/interiors/roomBoundary'
import { roomPath } from '../src/wayfinding/indoors'
import { techView } from '../src/interiors/hallView'
import { stubRoomCanvas } from './roomCanvas'

let room
beforeEach(() => {
  stubRoomCanvas()
  room = interior({ code: '032', level: 1 })
  room.scene.updateMatrixWorld(true)
})
afterEach(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

test('the TechHub connects both west doors to the elevator apron and the printer aisle', () => {
  expect(room.title).toBe('TechHub · First floor')
  const start = [room.spawn.x, room.spawn.z]
  for (const position of [[-7.75,-5.98], [-4.8,-1.65], [-4.8,1.53], [-2.8,4.97], [1.6,4.97]]) {
    expect(roomPath(room,start,{position}),String(position)).toBeTruthy()
  }
  for (const side of [-1,1]) {
    expect(room.exitTo({x:-7.75,z:6.15*side})).toMatchObject({x:-85.25,z:92+9.25*side})
    expect(atRoomExit(room,{x:-6,z:6.15*side})).toBe(false)
    expect(atRoomExit(room,{x:0,z:6.15*side})).toBe(false)
  }
  for (const position of [[0,0],[-1,3.2],[-6.45,5.2],[4,5],[0,-6.6]]) {
    expect(room.blocked(...position),String(position)).toBe(true)
  }
})

test('the glass doors align with the two exterior landings and the south glazing', () => {
  const view = techView(new Scene(), 10, vi.fn(), room.windows)
  const cam = new PerspectiveCamera(60,1,.035,75)
  for (const [x,s] of [[-7.36,1],[-8.12,-1],[-5.6,1],[-2.4,1],[.4,1]]) {
    cam.position.set(x,1.73,s*5.34)
    cam.lookAt(x,1.73,s*8)
    cam.updateMatrixWorld(true)
    const ray = new Raycaster(cam.position,new Vector3(0,0,s),0,1.72)
    const hits = ray.intersectObject(room.scene,true)
    expect(hits.some(h=>h.object.material.transparent),String(x)).toBe(true)
    expect(hits.some(h=>!h.object.material.transparent),String(x)).toBe(false)
    expect(view.through(cam,'high')?.position.toArray()).toEqual([x-77.5,11.73,92+s*5.34])
  }
})

test('one glass layer at the north jamb and secured pulls on both doors', () => {
  const hits = (x,y,s) => new Raycaster(
    new Vector3(x,y,s*6.3),new Vector3(0,0,s),0,.46
  ).intersectObject(room.scene,true)
  expect(hits(-6.82,1.66,-1).filter(h=>h.object.material.transparent)).toHaveLength(1)
  for (const s of [-1,1]) for (const offset of [-.102,.102]) {
    // Look along X between the crossbar and the pull. A mount bridges them.
    const ray = new Raycaster(new Vector3(-7.75+offset-.049,1.01,s*(6.6-.076)),new Vector3(1,0,0),0,.093)
    expect(ray.intersectObject(room.scene,true).length).toBeGreaterThan(0)
  }
})

test('ten cabinet-sized printers share a batch and face the long bench or a return', () => {
  const housings = []
  room.scene.traverse(mesh => {
    if (mesh.geometry?.type !== 'BoxGeometry' || !mesh.isInstancedMesh) return
    const m = new Matrix4()
    for (let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,m)
      const v = new Vector3().setFromMatrixScale(m)
      if (Math.abs(v.x-.389)<.001 && Math.abs(v.y-.457)<.001 && v.z>.34 && v.z<.39) {
        const p = new Vector3().setFromMatrixPosition(m)
        housings.push({mesh, x:p.x, z:p.z})
      }
    }
  })
  expect(housings).toHaveLength(10)
  expect(new Set(housings.map(a=>a.mesh)).size).toBe(1)
  expect(housings.filter(a=>a.z<3.45)).toHaveLength(7)
  for (const {x,z} of housings) expect(room.blocked(x,z)).toBe(true)
})

test('visitors can approach every seat and cannot sit through a glass screen', () => {
  const queue = [[0,0]], seen = new Set(), seats = new Set()
  while (queue.length) {
    const [x,z] = queue.pop()
    const cell = x*512+z
    if (seen.has(cell)) continue
    seen.add(cell)
    const p = {x:room.spawn.x+x*.122,z:room.spawn.z+z*.122}
    if (room.blocked(p.x,p.z) || atRoomExit(room,p)) continue
    const option = room.seating.action(p)
    if (option) {
      const seat = option[2]
      seats.add(seat)
      if (seat.x < -5 && seat.z>4) expect(p.z).toBeGreaterThan(4.39)
      if (seat.z < 0) expect(p.z).toBeLessThan(.02)
    }
    queue.push([x-1,z],[x+1,z],[x,z-1],[x,z+1])
  }
  expect(room.seating.seats.filter(s=>!seats.has(s))).toEqual([])
})

test('the four high stools face the work, with a standing approach behind each seat', () => {
  const stools = room.seating.seats.filter(a=>a.y>1.38)
  expect(stools).toHaveLength(4)
  for (const s of stools) {
    const approach = [s.x,s.z+.63]
    expect(roomPath(room,[room.spawn.x,room.spawn.z],{position:approach})).toBeTruthy()
    const sit = room.seating.action({x:approach[0],z:approach[1]})
    expect(sit?.[2]).toBe(s)
    expect(s.yaw).toBe(0)
    sit[1]()
    expect(room.seating.seat).toBe(s)
    room.seating.stand()
  }
})

test('the west lending counter and storage leave the main aisle and both doors clear', () => {
  expect(room.blocked(-9.37,1.15)).toBe(true)
  expect(room.blocked(-9.46,3.11)).toBe(true)
  for (const z of [1.2,3.1,4.6,5.92]) {
    expect(room.blocked(-7.75,z)).toBe(false)
    expect(roomPath(room,[-4.78,-1.65],{position:[-7.75,z]})).toBeTruthy()
  }
  const view = new Raycaster(new Vector3(-7.9,1.32,3.11),new Vector3(-1,0,0),0,1.8)
  expect(view.intersectObject(room.scene,true).length).toBeGreaterThan(0)
})

test('workstation keyboards, computer bases and cutter mat sit on the worktops', () => {
  const parts = []
  room.scene.traverse(mesh => {
    if (mesh.geometry?.type !== 'BoxGeometry' || !mesh.isInstancedMesh) return
    const m = new Matrix4()
    for (let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,m)
      const {x,y,z} = new Vector3().setFromMatrixPosition(m)
      const size = new Vector3().setFromMatrixScale(m)
      const w = Math.round(size.x*1000)
      const equipment = z>5.6 ? [290,346,53,149,917] : x < -8.99 && z>0 ? [291,423,342] : []
      if (y>.74 && y<.95 && equipment.includes(w)) {
        parts.push(w)
        const down = new Raycaster(new Vector3(x,y,z),new Vector3(0,-1,0),0,.32)
        const top = down.intersectObject(room.scene,true).find(h=>h.object.material.name==='wood')
        expect(top?.point.y,String(w)).toBeCloseTo(y-size.y/2,4)
      }
    }
  })
  expect(parts.filter(w => w===149)).toHaveLength(2)
  expect(parts).toHaveLength(17)
})

test('the poster beside the plotter draws the active campus footprint once on entry', () => {
  const old = document.createElement
  const lineTo = vi.fn()
  document.createElement = () => {
    const canvas = old()
    canvas.getContext('2d').lineTo = lineTo
    return canvas
  }
  const local = interior({code:'032',level:1,footprints:[{code:'032',p:[[0,0],[113,45],[100,59]]}]})
  try {
    expect(lineTo).toHaveBeenCalledWith(113,45)
    const calls = lineTo.mock.calls.length
    local.light(.3,true)
    expect(lineTo.mock.calls).toHaveLength(calls)
  } finally {
    local.dispose()
    document.createElement = old
  }
})
