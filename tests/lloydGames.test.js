import { Box3, Color, Matrix4, Raycaster, Vector3 } from 'three'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { lloyd } from '../src/world/houses/houseRooms'
import { roomKit } from '../src/interiors/roomKit'
import { campusRoom } from '../src/interiors/campusRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

const pingPong = { x: -1.85, z: 1.87, w: 1.57, d: 2.73 }
const foosball = { x: 2.66, z: -3.79, w: 1.35, d: 0.9 }

// World bounds of every instance below head height inside one footprint.
function partsIn({ x, z, w, d }) {
  const room = campusRoom('054', 0)
  const parts = []
  const matrix = new Matrix4()
  try {
    room.scene.traverse((mesh) => {
      if (!mesh.isInstancedMesh) return
      mesh.geometry.computeBoundingBox()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const bounds = new Box3().copy(mesh.geometry.boundingBox).applyMatrix4(matrix)
        const center = bounds.getCenter(new Vector3())
        if (Math.abs(center.x - x) > w / 2 || Math.abs(center.z - z) > d / 2 || center.y > 1.2)
          continue
        const color = new Color()
        mesh.getColorAt(i, color)
        parts.push({ bounds, center, color, size: bounds.getSize(new Vector3()) })
      }
    })
    return parts
  } finally {
    room.dispose()
  }
}

function expectFootprint(parts, { x, z, w, d }) {
  expect(parts.length).toBeGreaterThan(0)
  const all = parts.reduce((box, part) => box.union(part.bounds), new Box3())
  expect(all.min.x).toBeCloseTo(x - w / 2, 3)
  expect(all.max.x).toBeCloseTo(x + w / 2, 3)
  expect(all.min.z).toBeCloseTo(z - d / 2, 3)
  expect(all.max.z).toBeCloseTo(z + d / 2, 3)
  expect(all.min.y).toBeCloseTo(0, 3)
}

test('a blue ping pong table has white edges, a long center line and a net', () => {
  const parts = partsIn(pingPong)
  expectFootprint(parts, pingPong)
  const top = parts.find(
    ({ size, color }) => size.x > 1.56 && size.z > 2.72 && color.b > color.r * 2,
  )
  expect(top).toBeDefined()
  const lines = parts.filter(({ size, color }) => size.y < 0.005 && color.r > 0.5 && color.g > 0.5)
  expect(lines).toHaveLength(5)
  expect(
    lines.filter(({ center, size }) => Math.abs(center.x - pingPong.x) < 0.001 && size.z > 2.6),
  ).toHaveLength(1)
  const net = parts.find(({ size }) => size.x > 1.5 && size.z < 0.03 && size.y > 0.1)
  expect(net.center.z).toBeCloseTo(pingPong.z, 3)
  expect(net.bounds.min.y).toBeCloseTo(top.bounds.max.y, 3)
})

test('a four-legged foosball cabinet has handles projecting from both long sides', () => {
  const parts = partsIn(foosball)
  expectFootprint(parts, foosball)
  expect(parts.filter(({ bounds }) => Math.abs(bounds.min.y) < 0.001)).toHaveLength(4)
  const grips = parts.filter(({ size }) => size.z > 0.1 && size.z < 0.13)
  for (const side of [-1, 1]) {
    const edge = foosball.z + (side * foosball.d) / 2
    expect(
      grips.filter(({ bounds }) => Math.abs((side < 0 ? bounds.min.z : bounds.max.z) - edge) < 0.001),
    ).toHaveLength(4)
  }
})

test('both tables block visitors at their visible edges', () => {
  const room = campusRoom('054', 0)
  try {
    for (const { x, z, w, d } of [pingPong, foosball]) {
      expect(room.blocked(x, z)).toBe(true)
      for (const side of [-1, 1]) {
        // The room keeps a 0.23 m body radius around every solid.
        expect(room.blocked(x + side * (w / 2 + 0.22), z)).toBe(true)
        expect(room.blocked(x, z + side * (d / 2 + 0.22))).toBe(true)
      }
    }
    expect(room.blocked(pingPong.x + pingPong.w / 2 + 0.25, pingPong.z)).toBe(false)
    expect(room.blocked(pingPong.x, pingPong.z - pingPong.d / 2 - 0.25)).toBe(false)
    expect(room.blocked(foosball.x, foosball.z + foosball.d / 2 + 0.25)).toBe(false)
  } finally {
    room.dispose()
  }
})

test('the path to the exit, the viewpoints and the piano stay as before', () => {
  const room = campusRoom('054', 0)
  try {
    let points = 0
    for (const x of [-0.35, 0, 0.35])
      for (let i = 0; -0.29 + i * 0.05 <= room.exit; i++) {
        expect(room.blocked(x, -0.29 + i * 0.05)).toBe(false)
        points++
      }
    expect(points).toBe(336)
    expect(room.spawn).toEqual({ x: -0.89, z: -0.3, yaw: 0.235, pitch: 0.065 })
    expect(room.blocked(-0.89, -0.3)).toBe(false)
    expect(room.blocked(-0.42, 4.52)).toBe(false)
    expect(room.blocked(-3.01, -4.11)).toBe(true)
  } finally {
    room.dispose()
  }
})

test('two breaks in Lloyd’s curtain wall admit light beside the lamp and behind foosball', () => {
  const k = { ...roomKit(54), w:4.85, d:5.8, h:3.46, code:'054', dayPanes:[] }
  lloyd(k)
  const panes = k.dayPanes.filter(p => p.position.z < -5.6).sort((a,b)=>a.position.x-b.position.x)
  expect(panes).toHaveLength(2)
  const [left, right] = panes
  expect(left.position.x + left.geometry.parameters.width/2).toBeLessThan(-1.2)
  expect(left.geometry.parameters.height).toBeGreaterThan(2)
  expect(right.position.x).toBeCloseTo(foosball.x,0)
  expect(right.geometry.parameters.height).toBeGreaterThan(3)
})

test('the piano keeps the same shoulder clearance along every key as along the case', () => {
  const room=campusRoom('054',0)
  try {
    for (const u of [-.58,0,.55]) {
      const point=v=>[-3.01+u*Math.cos(.45)+v*Math.sin(.45),-4.11-u*Math.sin(.45)+v*Math.cos(.45)]
      expect(room.blocked(...point(1.037+.215)),String(u)).toBe(true)
      expect(room.blocked(...point(1.037+.251)),String(u)).toBe(false)
    }
    expect(room.blocksLabel(-3.01,-4.11,1.68)).toBe(false)
  } finally { room.dispose() }
})

test('Lloyd has a glazed pair, a transom and a floor rack clear of the billiard aisle', () => {
  const room=campusRoom('054',0)
  room.scene.updateMatrixWorld(true)
  const hit=(x,y)=>new Raycaster(new Vector3(x,y,-4.68),new Vector3(0,0,-1),0,1.22)
    .intersectObject(room.scene,true)[0]
  try {
    for(const y of [1.77,2.8]) for(const x of [-2.59,-1.67])
      expect(hit(x,y)?.object.material.map?.isCanvasTexture,[x,y].join()).toBe(true)
    expect(hit(-2.13,1.77)?.object.material.name).toBe('metal')
    expect(hit(1.27,1.31)?.distance).toBeLessThan(.72)
    expect(room.blocked(1.27,-5.041)).toBe(true)
    expect(room.blocked(1.27,-4.79)).toBe(false)
    expect(room.blocked(-1.74,-5.33)).toBe(false)
  } finally { room.dispose() }
})

test('the metal corners wrap the Lloyd table without closing its pockets', ()=>{
  const room=campusRoom('054',0)
  room.scene.updateMatrixWorld(true)
  const fromAbove=(x,z)=>new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0),0,.24)
    .intersectObject(room.scene,true)[0]
  try {
    for (const s of [-1,1]) for (const t of [-1,1]) {
      expect(fromAbove(s*1.389,-2.93+t*.713)?.object.material.name).toBe('metal')
      expect(fromAbove(s*1.304,-2.93+t*.658)?.point.y).toBeLessThan(.8)
      expect(fromAbove(s*1.362,-2.93+t*.658)?.point.y).toBeLessThan(.8)
    }
  } finally { room.dispose() }
})

test('both centre castings leave room over the side pockets',()=>{
  const room=campusRoom('054',0)
  room.scene.updateMatrixWorld(true)
  try {
    for(const sign of [-1,1]) for(const z of [.6,.658,.705]) {
      const start=new Vector3(0,1,-2.93+sign*z)
      const ray=new Raycaster(start,new Vector3(0,-1,0),0,.24)
      expect(ray.intersectObject(room.scene,true)[0].point.y).toBeLessThan(.8)
    }
  } finally { room.dispose() }
})

test('all six pockets have a recessed black liner and a raised far lip',()=>{
  const room=campusRoom('054',0)
  room.scene.updateMatrixWorld(true)
  try {
    for(const s of [-1,1]) for(const x of [-1.304,0,1.304]) {
      const p=new Vector3(x,.855,-2.93+s*.658)
      const towardRail=new Raycaster(p,new Vector3(0,0,s),0,.075)
      const hit=towardRail.intersectObject(room.scene,true)[0]
      expect(hit?.object.material.name,[s,x].join()).toBe('matte')
      expect(hit.distance).toBeGreaterThan(.059)
      const fromTop=new Raycaster(new Vector3(x,1,p.z+s*.072),new Vector3(0,-1,0),0,.22)
      expect(fromTop.intersectObject(room.scene,true)[0].point.y).toBeGreaterThan(.916)
    }
  } finally { room.dispose() }
})

test('Lloyd hardware is fixed to the terrace glass and the cue rack',()=>{
  const room=campusRoom('054',0)
  room.scene.updateMatrixWorld(true)
  function bracket(x,y,z) {
    const ray=new Raycaster(new Vector3(x-.027,y,z),new Vector3(1,0,0),0,.024)
    return ray.intersectObject(room.scene,true).length>0
  }
  try {
    for (const s of [-1,1]) for (const u of [.109,.752])
      expect(bracket(-2.13+s*u,1.014,-5.72)).toBe(true)
    for (const s of [-1,1])
      expect(bracket(1.27+s*.171,1.831,-5.31)).toBe(true)
  } finally { room.dispose() }
})

test('the rear piano leg touches the underside of the curved tail',()=>{
  const room=campusRoom('054',0)
  room.scene.updateMatrixWorld(true)
  try {
    const p=new Vector3(-3.01+.32*Math.cos(.45)-.644*Math.sin(.45),.731,
      -4.11-.32*Math.sin(.45)-.644*Math.cos(.45))
    const ray=new Raycaster(p.add(new Vector3(-.086,0,0)),new Vector3(1,0,0),0,.074)
    expect(ray.intersectObject(room.scene,true).length).toBeGreaterThan(0)
  } finally { room.dispose() }
})
