import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { campusRoom } from '../src/interiors/campusRooms'
import { roomPath } from '../src/wayfinding/indoors'
import { stubRoomCanvas } from './roomCanvas'
import { roomKit } from '../src/interiors/roomKit'
import { dabneySpaces } from '../src/world/dabney/dabneyLibrary'
import { referenceCases } from '../src/world/dabney/dabneyFittings'

beforeEach(stubRoomCanvas)
afterEach(()=>vi.unstubAllGlobals())

// Traverse normal walkable floor with the actual selection radius. An
// empty cell three seats away from the aisle isn't an accessible chair.
function inspect(room) {
  const step=.13, points=[], searched=new Set(), seen=new Set()
  const next=[[0,0]]
  while(next.length) {
    const [i,j]=next.pop(), key=i*1024+j
    if (searched.has(key)) continue
    searched.add(key)
    const x=room.spawn.x+i*step,z=room.spawn.z+j*step
    if(room.blocked(x,z)) continue
    const p={x,z}
    points.push(p)
    if (room.leaveAt(p)) continue
    const action=room.seating.action(p)
    if(action) seen.add(action[2])
    next.push([i-1,j],[i+1,j],[i,j-1],[i,j+1])
  }
  expect(points.some(p=>room.leaveAt(p))).toBe(true)
  expect(room.seating.seats.filter(s=>!seen.has(s))).toEqual([])
  for(const seat of room.seating.seats) expect(room.blocked(seat.x,seat.z)).toBe(true)
  room.scene.traverse(o=>{
    if (o.isInstancedMesh) expect(o.instanceMatrix.array.every(Number.isFinite)).toBe(true)
  })
  return points
}

test('the original east wing retains its own layout',()=>{
  const room=campusRoom('040',0)
  try {
    expect(room.title).toBe('Dabney Hall east wing')
    expect(room.blocked(6,0)).toBe(true)
  } finally {room.dispose()}
})

test('both handles meet the stair doors, open folios rest on the book and the periodicals sign clears the rim',()=>{
  for (const level of [1,2]) {
    const [,w,d,h,build]=dabneySpaces[level]
    const kit={...roomKit(40),w,d,h,dayPanes:[]}
    const fixture=kit.fixture,boxes=[],panels=[]
    const {box,panel}=kit
    kit.box=(x,y,z,w,h,d,...etc)=>{
      boxes.push({x,y,z,w,h,d})
      return box(x,y,z,w,h,d,...etc)
    }
    kit.panel=(x,y,z,w,h,...etc)=>{
      panels.push({x,y,z,w,h})
      return panel(x,y,z,w,h,...etc)
    }
    const parts=[]
    kit.fixture=(x,z,a)=>{
      const f=fixture(x,z,a)
      if(x> -5.66 || z<3.5) return f
      return {...f,box(x,y,z,w,h,d,...etc){
        parts.push({x,y,z,w,h,d})
        f.box(x,y,z,w,h,d,...etc)
      }}
    }
    build(kit)
    try {
      const knob=parts.find(p=>p.y===.944), leaf=parts.find(p=>p.h===2.21)
      expect(knob.z+knob.d/2).toBeGreaterThanOrEqual(leaf.z-leaf.d/2)
      if(level===1) {
        // The fanlight above the south doors continues well above both
        // doors and bookcases. Caltech Filming shows a slender arch.
        const arch=panels.find(p=>p.x===0 && p.z>4.5 && p.h>3)
        expect(arch.h/arch.w).toBeGreaterThan(1.85)
        expect(arch.y+arch.h/2).toBeLessThan(h)
        const top=boxes.find(p=>p.x===1.83 && p.w===1.832)
        const face=panels.find(p=>p.x===1.83)
        expect(face.z).toBeGreaterThan(top.z+top.d/2)
        for (const x of [2.701,3.041]) {
          const page=boxes.find(p=>Math.abs(p.x-x)<.001 && p.w===.325)
          const block=boxes.find(p=>Math.abs(p.x-x)<.01 && p.w===.339)
          expect(page.y-page.h/2).toBeLessThan(block.y+block.h/2)
        }
      }
    } finally {kit.dispose()}
  }
})

test('the library has two sets of four lounge chairs, four reading tables and a smaller desk',()=>{
  const room=campusRoom('040',1)
  try {
    expect(room.title).toBe('Dabney Library · Reading room')
    expect(room.seating.seats).toHaveLength(26)
    expect(room.seating.seats.filter(s=>Math.abs(s.z)<.8)).toHaveLength(8)
    expect(room.leaveAt({x:0,z:4.25})).toBe(true)
    expect(room.leaveAt({x:0,z:-4.25})).toBe(true)
    expect(room.leaveAt(room.spawn)).toBe(false)
    const points=inspect(room)
    for(const sign of [1,-1]) {
      expect(points.some(p=>Math.abs(p.x)<.6 && sign*p.z>4)).toBe(true)
      expect(room.blocked(sign*4.14,-2.63)).toBe(true)
      expect(room.blocksLabel(sign*4.14,-2.63,1.9)).toBe(false)
    }
    expect(roomPath(room,[room.spawn.x,room.spawn.z],{position:[0,-3.3]})).toBeTruthy()
    expect(points.some(p=>p.x< -5.9 && p.z>3.25)).toBe(true)
    room.light(.8,false)
    room.light(.05,true)
  } finally {room.dispose()}
})

test('the long reference cases have varied spines without one map or draw per bay',()=>{
  const room=campusRoom('040',1)
  try {
    const faces=[],maps=new Set(),materials=new Set()
    room.scene.traverse(o=>{
      if (!o.isMesh) return
      materials.add(o.material.name)
      if (o.geometry.parameters?.width===5 && o.material.map) {
        faces.push(o.geometry)
        maps.add(o.material.map)
      }
    })
    expect(faces).toHaveLength(2)
    expect(maps.size).toBe(1)
    expect([...maps][0].image.width).toBeGreaterThanOrEqual(5*300)
    expect(faces[0].attributes.uv.getX(0)).not.toBe(faces[1].attributes.uv.getX(0))
    expect(materials.has('damask')).toBe(true)
    expect(materials.has('studded')).toBe(true)
  } finally {room.dispose()}
})

test('the molding rests on the top ledge of the journal cases',()=>{
  const kit=roomKit(2)
  try {
    const parts=[]
    const shelf=referenceCases({...kit,fixture(...args) {
      const f=kit.fixture(...args)
      return {...f,box(x,y,z,w,h,d,...etc){
        parts.push({y,w,h,d})
        f.box(x,y,z,w,h,d,...etc)
      }}
    }})
    shelf(0,0,0,3)
    const ledge=parts.find(p=>p.d===.56), crown=parts.find(p=>p.d===.586)
    expect(crown.y-crown.h/2).toBeLessThanOrEqual(ledge.y+ledge.h/2)
  } finally {kit.dispose()}
})

test('both levels use the upholstered material on desk chairs',()=>{
  for (const level of [1,2]) {
    const room=campusRoom('040',level)
    try {
      const materials=[]
      room.scene.traverse(o=>{
        if (o.material?.name==='studded') materials.push(o.material)
      })
      expect(materials.length).toBeGreaterThan(0)
      expect(materials.every(m=>m.map?.isTexture)).toBe(true)
    } finally {room.dispose()}
  }
})

test('the fanlight bars stop at the curved frame',()=>{
  const canvas=document.createElement.bind(document)
  const ends=[]
  vi.spyOn(document,'createElement').mockImplementation((...args)=>{
    const element=canvas(...args)
    const ctx=element.getContext('2d')
    ctx.lineTo=(x,y)=>{
      // Ignore the separately transformed scrolls inside each diamond.
      if(element.height===1010 && ctx.lineWidth===12 && y<253) ends.push([x,y])
    }
    return element
  })
  try {
    const room=campusRoom('040',1)
    room.dispose()
    expect(ends).toHaveLength(2)
    for(const [x,y] of ends) {
      const radius=Math.hypot(x-260,y-253)
      expect(radius).toBeGreaterThanOrEqual(247)
      expect(radius).toBeLessThanOrEqual(257)
    }
  } finally {vi.restoreAllMocks()}
})

test('the lower stacks have continuous shelf aisles and an isolated four-seat AV study area',()=>{
  const room=campusRoom('040',2)
  try {
    expect(room.title).toBe('Dabney Library · Basement stacks')
    expect(room.seating.seats).toHaveLength(4)
    expect(room.seating.seats.every(s=>s.x>2 && s.z>0)).toBe(true)
    expect(room.leaveAt(room.spawn)).toBe(false)
    const pts=inspect(room)
    expect(pts.filter(p=>p.z< -4 && Math.abs(p.x)>3).length).toBeGreaterThan(8)
    expect(pts.some(p=>p.x>4 && p.z>2)).toBe(true)
    expect(room.blocked(-4,4)).toBe(true)
    expect(room.blocked(-4,3.3)).toBe(true)
    expect(room.blocked(0,4)).toBe(true)
    room.light(1,false)
    room.light(0,true)
  } finally {room.dispose()}
})
