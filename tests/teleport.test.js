import { lectureHeight } from '../src/world/lectures/lectureTiers'
import { stubRoomCanvas } from './roomCanvas'
import { interior } from '../src/interiors/interiors'
import { campusRoom } from '../src/interiors/campusRooms'
import { gymPlan } from '../src/world/braun/braunCourt'
import { expect, test, vi } from 'vitest'
import { enter, handle, leave, lobby } from '../rooms/state'
import { ground, indoorBlock, staticBlock, roomExit } from '../rooms/playfield'
import { acceptLanding } from '../rooms/motion'
import { atRoomExit } from '../src/interiors/roomBoundary'
import positions from '../rooms/seatPositions.json'
import { clusters } from '../src/together/markers'
import { libraryRooms, packPose, validCommand } from '../src/together/protocol'
import { buildingSpaces, spaceKey } from '../src/interiors/buildingSpaces'

const now = 120000
function setup() {
  const key = crypto.randomUUID()
  const s = lobby(key, now)
  const a = enter(s, key, null, now)
  const b = enter(s, key, null, now)
  a.pose = { room: '', x: -11, z: 103, mode: 0, yaw: 0, pitch: 0, y: ground(-11, 103) }
  b.pose = { ...a.pose, x: -24, z: -33, y: ground(-24, -33) }
  let seq = 0
  const jump = (id = b.id, capabilities = {}) =>
    handle(s, a, { type: 'teleport', id, seq: ++seq, ...capabilities, pose: { x: 480, z: 423 } }, now)
  return { a, b, s, jump }
}

test.each([-4.05, 4.05])('a guest with the original Fleming hall cannot cross the old wall at %s', x => {
  const { s, a, b, jump } = setup()
  const initial = { ...a.pose }
  Object.assign(b.pose, {room:'057', x, z:14.51, yaw:0, y:0})
  expect(jump()).toMatchObject({ event:{type:'teleportError', seq:1}, to:[a.id] })
  expect(jump(b.id, {librarySpaces:true}).event.type).toBe('teleportError')
  expect(a.pose).toEqual(initial)
  b.pose.z = 10.47
  expect(jump().event.type).toBe('move')
  expect(a.pose.z).toBeLessThanOrEqual(10.88)
  // At the dining wall 10.876 m is legal and travels as 10.88 m.
  b.pose.z = 10.88
  expect(jump().event.type).toBe('move')
  expect(a.pose.z).toBeLessThan(10.88)
  b.pose.z = 14.51
  const result = jump(b.id,{extendedVisits:true})
  expect(result.event.type).toBe('move')
  expect(a.pose.z).toBeGreaterThan(11.4)
})

test('both Fleming arches accept seven more visitors beside every occupied chair', () => {
  stubRoomCanvas()
  const model = campusRoom('057')
  try {
    const chairs = positions['057']
    expect(chairs).toHaveLength(86)
    for (const [i, [xx,zz]] of chairs.entries()) {
      const {s,a,b} = setup()
      const chair = model.seating.seats[i]
      Object.assign(b.pose,{room:'057',x:xx/1000,z:zz/1000,sitting:true,y:.44,yaw:chair.yaw})
      for (let j=0;j<7;j++) {
        const visitor = j ? enter(s,s.key,null,now) : a
        visitor.pose = {...a.pose,room:'',x:-11,z:103,y:ground(-11,103)}
        const result = handle(s,visitor,{type:'teleport',id:b.id,extendedVisits:true,seq:1},now)
        const prompt = 'Fleming chair '+i+' guest '+j
        expect(result?.event?.type,prompt).toBe('move')
        const at = visitor.pose
        expect(at.room).toBe('057')
        expect(at.z > 10.88,prompt).toBe(i >= 80)
        expect(model.leaveAt(at),prompt).toBe(false)
        expect(model.blocked(at.x, at.z),prompt).toBe(false)
        for (const other of s.players) if (other!==visitor)
          expect(Math.hypot(other.pose.x-at.x,other.pose.z-at.z),prompt).toBeGreaterThanOrEqual(.58)
      }
    }
  } finally {
    model.dispose()
    vi.unstubAllGlobals()
  }
})

test('teammate jump uses the latest position, clears relay progress and rejects replays', () => {
  const { a, b, s, jump } = setup()
  b.pose.z = -54
  s.game = { name: 'relay', stamps: [] }
  a.arrived = 0
  expect(jump().event).toMatchObject({ type: 'move', id: a.id, teleport: 1, jump: true })
  const d = Math.hypot(a.pose.x - b.pose.x, a.pose.z - b.pose.z)
  expect(d).toBeGreaterThan(0.58)
  expect(d).toBeLessThan(3)
  expect(a.arrived).toBeUndefined()
  expect(handle(s, a, { type: 'teleport', id: b.id, seq: 1 }, now)).toBeUndefined()
  expect(staticBlock(a.pose.x, a.pose.z)).toBe(false)
})

test('a flyer over a roof leads to safe ground, never to a flying or mounted state', () => {
  const { a, b, jump } = setup()
  Object.assign(b.pose, { mode: 1, x: -24, z: -173, y: 90 })
  expect(staticBlock(b.pose.x, b.pose.z)).toBe(true)
  expect(jump().event.type).toBe('move')
  expect(a.pose.mode).toBe(0)
  expect(a.pose.y).toBe(ground(a.pose.x, a.pose.z))
  expect(staticBlock(a.pose.x, a.pose.z)).toBe(false)
})

test('room visitors land near the selected player on their own floor', () => {
  const { a, b, jump } = setup()
  b.pose = { ...b.pose, room: '043-2', x: 0, y: 0, z: 0 }
  expect(jump().event.type).toBe('move')
  expect(a.pose.room).toBe('043-2')
  expect(indoorBlock(a.pose.room, a.pose.x, a.pose.z)).toBe(false)
})

test('the library capability covers the new spaces but preserves dining and the east wing',()=>{
  const extra=['040','099'].flatMap(code=>buildingSpaces[code].slice(1).map((_,i)=>spaceKey(code,i+1)))
  expect(libraryRooms).toEqual(extra)
})

test('only a boolean can opt in to a library landing',()=>{
  const request={type:'teleport',seq:1,id:2}
  for (const value of [1,'true',null,{},[]])
    expect(validCommand({...request,librarySpaces:value})).toBe(false)
  expect(validCommand(request)).toBe(true)
  expect(validCommand({...request,librarySpaces:true})).toBe(true)
})

test.each([
  ['040-1',0,3.435],['040-2',-5.741,2.176],['099-1',0,2.79],
])('a stale pin on an older tab cannot pull its visitor into %s',(room,x,z)=>{
  const {s,a,b,jump}=setup()
  const initial={...a.pose}
  const outside={...b.pose}
  Object.assign(b.pose,{room,x,z,y:0})
  expect(jump()).toMatchObject({event:{type:'teleportError',seq:1},to:[a.id]})
  expect(a.pose).toEqual(initial)
  b.pose=outside
  expect(jump().event).toMatchObject({type:'move',teleport:2})
  expect(a.pose.room).toBe('')
  Object.assign(b.pose,{room,x,z,y:0})
  const result=handle(s,a,{type:'teleport',id:b.id,seq:3,librarySpaces:true},now)
  expect(result.event.type).toBe('move')
  expect(a.pose.room).toBe(room)
  expect(indoorBlock(room,a.pose.x,a.pose.z)).toBe(false)
})

test.each([
  ['046',1,[-3.49,4.245],[[-4.4,4.01],[-4.38,4.34]]],
  ['040',1,[0,3.435],[[0,-4.2],[0,4.2]]],
])('a shared arrival in %s-%d recognizes every exit and preserves the exact spawn',(code,level,start,ends)=>{
  stubRoomCanvas()
  const model=campusRoom(code,level)
  const room=code+'-'+level
  try {
    expect(model.spawn.x).toBeCloseTo(start[0])
    expect(model.spawn.z).toBeCloseTo(start[1])
    for(const [x,z] of [start,...ends]) {
      const {s,a}=setup()
      const leaves=atRoomExit(model,{x,z})
      expect(leaves).toBe(x!==start[0] || z!==start[1])
      expect(roomExit(room,x,z),[room,x,z].join()).toBe(leaves)
      expect(acceptLanding(s,a,{...a.pose,room,x,z,y:0},now)).toBe(!leaves)
    }
  } finally {
    model.dispose()
    vi.unstubAllGlobals()
  }
})

test('visitors require the Lloyd survey to follow a diner and can retry at billiards',()=>{
  const {a,b,jump}=setup()
  const initial={...a.pose}
  const guest={...b.pose,room:'054-1',x:1.61,z:4.5,y:0}
  b.pose=guest
  for(const lloydDining of [1,'true',[],null,{}])
    expect(validCommand({type:'teleport',id:b.id,seq:1,lloydDining})).toBe(false)
  expect(jump(b.id,{castGallery:true,librarySpaces:true,extendedVisits:true,techHub:true})).toMatchObject({
    event:{type:'teleportError',seq:1},to:[a.id],
  })
  expect(a.pose).toEqual(initial)
  b.pose={...guest,room:'054',x:.46,z:1.083}
  expect(jump().event).toMatchObject({type:'move',teleport:2})
  expect(a.pose.room).toBe('054')
  b.pose=guest
  expect(jump(b.id,{lloydDining:true}).event).toMatchObject({type:'move',teleport:3})
  expect(a.pose.room).toBe('054-1')
})

test('older visitors can retry outside after attempting to join a CAST visitor',()=>{
  const {a,b,jump}=setup()
  const initial={...a.pose}, outside={...b.pose}
  Object.assign(b.pose,{room:'046-1',x:2.65,z:-2.98,y:0})
  for(const castGallery of [1,'true',[],null,{}])
    expect(validCommand({type:'teleport',id:b.id,seq:1,castGallery})).toBe(false)
  expect(jump(b.id,{librarySpaces:true,extendedVisits:true,techHub:true})).toMatchObject({
    event:{type:'teleportError',seq:1},to:[a.id],
  })
  expect(a.pose).toEqual(initial)
  const gallery=b.pose
  b.pose=outside
  expect(jump().event).toMatchObject({type:'move',teleport:2})
  expect(a.pose.room).toBe('')
  const supported=setup()
  Object.assign(supported.b.pose,gallery)
  expect(supported.jump(supported.b.id,{castGallery:true}).event.type).toBe('move')
  expect(supported.a.pose.room).toBe('046-1')
})

test('TechHub supports older visitors without pulling them into the workshop',()=>{
  const {a,b,jump}=setup()
  const initial={...a.pose}
  Object.assign(b.pose,{room:'032-1',x:-7.75,z:5.42,y:0})
  for (const techHub of [1,'true',[],null,{}]) {
    expect(validCommand({type:'teleport', id:b.id, seq:1, techHub})).toBe(false)
  }
  expect(jump(b.id,{librarySpaces:true,extendedVisits:true})).toMatchObject({
    event:{type:'teleportError',seq:1},to:[a.id],
  })
  expect(a.pose).toEqual(initial)
  expect(jump(b.id,{techHub:true}).event.type).toBe('move')
  expect(a.pose.room).toBe('032-1')
})

test.each([
  ['032',-4.16,-1.65],['032',-4.16,1.53],
  ['032-1',-7.75,-6.15],['032-1',-7.75,6.15],
])('a teammate cannot land on the active exit for %s at %d,%d', (room,x,z)=>{
  const {s,a}=setup()
  const at={...a.pose,room,x,z,y:0}
  expect(acceptLanding(s,a,at,now)).toBe(false)
  expect(acceptLanding(s,a,{...at,x:room==='032'?-4.84:x,z:room==='032'?z:z*.89},now)).toBe(true)
})

const surveyedVisits=[['032',1],['040',1],['040',2],['046',1],['054',1],['099',1]]
test.each(surveyedVisits.flatMap(([code,level])=>[[code,level,'exact'],[code,level,'packed']]))(
  'seven friends can join every seated visitor in %s-%d (%s)',(code,level,format)=>{
  stubRoomCanvas()
  const model=campusRoom(code,level)
  const room=code+'-'+level
  try {
    expect(positions[room]).toHaveLength(model.seating.seats.length)
    for (const [i,[xx,zz]] of positions[room].entries()) {
      const {s,a,b}=setup()
      const chair=model.seating.seats[i]
      Object.assign(b.pose,{room,x:xx/1000,z:zz/1000,sitting:true,y:.44,yaw:chair.yaw})
      if (format==='packed') {
        b.pose=packPose({...b.pose,x:chair.x,z:chair.z,y:(chair.y??1.22)-.77})
        expect(b.pose?.sitting).toBe(true)
        if (room==='046-1') expect(b.pose.y).toBe(.46)
      }
      for (let j=0;j<7;j++) {
        const visitor=j ? enter(s,s.key,null,now) : a
        visitor.pose={...a.pose,room:'',x:-11,z:103,y:ground(-11,103)}
        const support=room==='032-1'?{techHub:true}:
          room==='046-1'?{castGallery:true}:
            room==='054-1'?{lloydDining:true}:{librarySpaces:true}
        const result=handle(s,visitor,{type:'teleport',id:b.id,...support,seq:1},now)
        const prompt=room+' chair '+i+' guest '+j
        expect(result?.event?.type,prompt).toBe('move')
        const at=visitor.pose
        expect(at.room).toBe(room)
        expect(at.y).toBe(0)
        expect(indoorBlock(room,at.x,at.z),prompt).toBe(false)
        expect(model.blocked(at.x,at.z),prompt).toBe(false)
        expect(atRoomExit(model,at),prompt).toBe(false)
        for (const other of s.players) if (other!==visitor)
          expect(Math.hypot(other.pose.x-at.x,other.pose.z-at.z),prompt).toBeGreaterThanOrEqual(.58)
      }
    }
  } finally {
    model.dispose()
    vi.unstubAllGlobals()
  }
})

test.each([
  ['054', 0.46],
  ['057', 0.42],
  ['099', 0.45],
])('a jump to each seated teammate in %s starts standing on the floor', (room, y) => {
  for (const [x, z] of positions[room]) {
    const { a, b, jump } = setup()
    Object.assign(b.pose, { room, x: x / 1000, z: z / 1000, sitting: true, y })
    const { event } = jump(b.id, room === '057' && z > 10880 ? { extendedVisits:true } : {})
    expect(event).toMatchObject({ type: 'move', id: a.id, jump: true })
    expect(a.pose.room).toBe(room)
    expect(a.pose.y).toBe(0)
    expect(indoorBlock(room, a.pose.x, a.pose.z)).toBe(false)
  }
})

test('joining the Feynman gallery requires a mutually supported room survey', () => {
  const {a,b,jump}=setup()
  const before={...a.pose}
  Object.assign(b.pose,{room:'033E', x:5.71,z:5.02,y:lectureHeight('033E',5.71,5.02)})
  expect(jump(b.id,{extendedVisits:true,librarySpaces:true}).event.type).toBe('teleportError')
  expect(a.pose).toEqual(before)
  expect(jump(b.id,{eastBridge:true}).event.type).toBe('move')
  expect(a.pose.room).toBe('033E')
  expect(roomExit('033E',a.pose.x,a.pose.z)).toBe(false)
})

test('only boolean clients opt into the extended survey', () => {
  const request = {type:'teleport', seq:1, id:2}
  for (const extendedVisits of [1, 'true', null, {}, []])
    expect(validCommand({...request, extendedVisits})).toBe(false)
  expect(validCommand({...request, extendedVisits:true})).toBe(true)
})

test.each(['003', '017', '033E', '046', '072', '074', '076', '077', '091', '096', 'ramo'])(
  'a jump into %s lands on the actual tread even across an aisle',
  (room) => {
    stubRoomCanvas()
    const model =
      room === '003'
        ? gymPlan()
        : interior(room === 'ramo' ? { code: '077', name: 'Ramo' } : { code: room })
    try {
      for (const [i, [x, z]] of positions[room].entries()) {
        const { a, b, jump } = setup()
        const seat = model.seating.seats[i]
        Object.assign(b.pose, {
          room,
          x: x / 1000,
          z: z / 1000,
          sitting: true,
          y: room === 'ramo' ? seat.y + 0.41 : (seat.y ?? 1.22) - 0.77,
          yaw: seat.yaw ?? 0,
        })
        expect(jump(b.id,room==='033E'?{eastBridge:true}:{}).event.type, room + ' seat ' + i).toBe('move')
        expect(a.pose.room).toBe(room)
        const at = a.pose
        const y = model.floor?.(at.x, at.z) ?? model.eyeHeight(at.x, at.z) - 1.66
        expect(at.y, room + ' chair ' + i).toBeCloseTo(y, 2)
        expect(model.blocked(at.x, at.z)).toBe(false)
        expect(Math.hypot(at.x - b.pose.x, at.z - b.pose.z)).toBeLessThan(6.01)
      }
    } finally {
      model.dispose?.()
      vi.unstubAllGlobals()
    }
  },
)

test('grouped players keep individual ids and unavailable jumps leave the visitor in place', () => {
  const { a, b, s, jump } = setup()
  const grouped = clusters(
    [
      { id: a.id, name: 'Quasar', x: 0, z: 1 },
      { id: b.id, name: 'Comet', x: 1, z: 1 },
    ],
    3,
    3,
  )
  expect(grouped[0].ids).toEqual([a.id, b.id])
  const initial = { ...a.pose }
  expect(jump(a.id).event.type).toBe('teleportError')
  s.carts[0].passenger = a.id
  expect(jump().event.type).toBe('teleportError')
  s.carts[0].passenger = null
  leave(s, b, now)
  expect(jump().event.type).toBe('teleportError')
  expect(a.pose).toEqual(initial)
})

test('seven friends can meet a seated classmate even in the outer Baxter aisles', () => {
  const room = '077'
  for (const [xx, zz] of positions[room]) {
    const x = xx / 1000,
      z = zz / 1000
    const { a, b, s } = setup()
    Object.assign(b.pose, {
      room,
      x,
      z,
      sitting: true,
      y: lectureHeight(room, x, z) + 0.43,
      yaw: Math.atan2(-x, z + 8.95),
    })
    for (let i = 0; i < 7; i++) {
      const guest = i === 0 ? a : enter(s, s.key, null, now)
      guest.pose = { ...a.pose, room: '', x: -11, z: 103, y: ground(-11, 103) }
      const result = handle(s, guest, { type: 'teleport', id: b.id, seq: 1 }, now)
      expect(result?.event?.type, 'guest ' + i + ' at ' + x + ',' + z).toBe('move')
      const at = guest.pose
      expect(at.room).toBe(room)
      expect(indoorBlock(room, at.x, at.z)).toBe(false)
      for (const other of s.players) {
        if (other === guest || Math.abs(other.pose.y - at.y) >= 1.2) continue
        expect(Math.hypot(other.pose.x - at.x, other.pose.z - at.z)).toBeGreaterThanOrEqual(0.58)
      }
    }
  }
})

test.each([
  [0, -232.59],
  [1, -230.99],
])('a map jump by path 50 avoids the trunk below a teammate in mode %d', (mode, z) => {
  const { a, b, jump } = setup()
  const x = 21.37
  b.pose = { ...b.pose, x, z, y: ground(x, z) + (mode ? 48 : 0), mode }
  expect(jump().event).toMatchObject({ type: 'move', id: a.id, jump: true })
  expect(a.pose.mode).toBe(0)
  expect(Math.hypot(a.pose.x - x, a.pose.z + 230.99)).toBeGreaterThan(0.5)
  expect(Math.hypot(a.pose.x - x, a.pose.z - z)).toBeLessThan(3.4)
})
