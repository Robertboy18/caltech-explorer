import { move } from '../src/geo'
import { test, expect, vi } from 'vitest'
import raw from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { catalog, nearby, interior } from '../src/interiors'
import { broadSite } from '../src/broadCafe'
import { placeBuilding } from '../src/foundations'
import { waterEdges } from '../src/water'
import { directory } from '../src/directory'
import { grid } from './terrainFixture'
const data = structuredClone(raw)
broadSite(data)
for (const b of data.buildings) placeBuilding(b, grid.elevation)
const visits = directory(points, data.buildings, waterEdges(data))
const rooms = catalog(data.buildings, visits)
test('all modeled footprints and numbered stops have a room', () => {
  expect(rooms.filter((r) => r.bounds)).toHaveLength(data.buildings.length)
  for (const v of visits)
    if (v.code)
      expect(
        rooms.some((r) => r.code === v.code),
        v.name,
      ).toBe(true)
  expect(rooms.find((r) => r.code === '003').type).toBe('Braun Gym')
  expect(rooms.find((r) => r.code === '043').type).toBe('Reading room')
  expect(new Set(rooms.map((r) => r.id)).size).toBe(rooms.length)
  expect(new Set(rooms.map((r) => r.type)).size).toBeGreaterThanOrEqual(12)
})
test('nearby detects exterior faces and courtyard walls', () => {
  const room = {
    bounds: [0, 0, 30, 30],
    rings: [
      [
        [0, 0],
        [30, 0],
        [30, 30],
        [0, 30],
      ],
      [
        [5, 5],
        [5, 25],
        [25, 25],
        [25, 5],
      ],
    ],
  }
  expect(nearby([room], { x: -4, z: 15 })).toBe(room)
  expect(nearby([room], { x: 6, z: 15 })).toBe(room)
  expect(nearby([room], { x: 15, z: 15 })).toBeUndefined()
})
test('entrances, aisles and exits stay clear in every generated room', () => {
  const context = {
    createLinearGradient: () => ({ addColorStop() {} }),
    beginPath() {},
    arc() {},
    lineTo() {},
    moveTo() {},
    fill() {},
    fillRect() {},
    fillText() {},
    scale() {},
    translate() {},
  }
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => context }),
  })
  try {
    for (const item of rooms) {
      // These entrances have their own movement tests. The library has
      // elevators facing west, so its center is inside the service core.
      if (item.type === 'Braun Gym' || item.code === '032') continue
      const room = interior(item)
      for (let z = room.exit + 0.1; z >= -2; z -= 0.25) {
        if (room.blocked(0, z)) throw Error(item.name + ' blocked at ' + z)
      }
      const walker = { x: 0, z: room.start }
      move(walker, 0, -room.start, room.blocked)
      expect(walker.z).toBeCloseTo(0)
      move(walker, 12, 0, room.blocked)
      expect(walker.x).toBeGreaterThan(0.3)
      move(walker, -walker.x, 0, room.blocked)
      move(walker, 0, room.exit + 0.1, room.blocked)
      expect(walker.z).toBeGreaterThan(room.exit)
      expect(room.blocked(0, room.start)).toBe(false)
      expect(room.blocked(0, room.exit + 0.6)).toBe(true)
      expect(room.scene.children.length).toBeLessThan(16)
      room.dispose()
    }
  } finally {
    vi.unstubAllGlobals()
  }
}, 30000)

test('the ninth floor links both elevators, the north study tables and south classroom', () => {
  const ctx = {
    createLinearGradient: () => ({ addColorStop() {} }),
    fillRect() {},
    fillText() {},
    scale() {},
    translate() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() {},
  }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  try {
    const room = interior(rooms.find((item) => item.code === '032'))
    expect(room.title).toMatch(/9/)
    const p = { ...room.spawn }
    const walk = (x, z) => {
      move(p, x - p.x, z - p.z, room.blocked)
      expect([p.x, p.z]).toEqual([expect.closeTo(x, 4), expect.closeTo(z, 4)])
    }
    expect(room.blocked(p.x, p.z)).toBe(false)
    expect(room.leaveAt(p)).toBe(false)
    expect(room.blocked(0, 0)).toBe(true)
    expect(room.blocked(-5, -7.4)).toBe(true)
    expect(room.blocked(0, 7.4)).toBe(true)
    expect(room.blocked(-8, 6)).toBe(true)
    walk(-5.1, -4.85)
    walk(-7.24, -4.85)
    walk(-7.24, -5.21)
    const sit = room.seating.action(p)
    expect(sit[0]).toBe('Sit down')
    sit[1]()
    expect(room.seating.seat.yaw).toBeCloseTo(0)
    expect(room.seating.seat.y).toBeLessThan(1.35)
    room.seating.stand()
    expect(room.seating.seat).toBeUndefined()
    walk(-7.24, -4.85)
    walk(5.16, -4.85)
    walk(5.16, 4.377)
    walk(-5.1, 4.377)
    walk(-5.1, 1.53)
    for (const z of [1.53, -1.65]) {
      walk(-5.1, z)
      walk(-3.94, z)
      expect(room.leaveAt(p)).toBe(true)
      walk(-5.1, z)
    }
    room.dispose()
    expect(room.scene.children).toHaveLength(0)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('Red Door links the north portal, espresso counter, lounge and store aisles',()=>{
  const ctx={fillRect(){},fillText(){},scale(){},translate(){},beginPath(){},moveTo(){},lineTo(){},arc(){},fill(){}}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>ctx})})
  const room=interior({code:'051'})
  try {
    const p={x:0,z:room.start}
    function walk(x,z) {
      move(p,x-p.x,z-p.z,room.blocked)
      expect([p.x,p.z]).toEqual([expect.closeTo(x,4),expect.closeTo(z,4)])
    }
    walk(0,1.43)
    const order=room.cafe.action(p,0)
    expect(order[0]).toBe('Order an espresso')
    order[1]()
    expect(room.cafe.action(p,200)).toBeUndefined()
    walk(0,-1)
    expect(room.cafe.action(p,900)).toBeUndefined()
    expect(room.cafe.label(3300)).toContain('Pick up')
    room.cafe.action(p,3300)[1]()
    expect(room.cafe.label(3301)).toBe('Red Door · Café')
    walk(-.4,-1)
    const seat=room.cafe.action(p,3400)
    seat[1]()
    expect(room.cafe.seat.y).toBeLessThan(1.3)
    room.cafe.action(p,3401)[1]()
    expect(room.cafe.seat).toBeUndefined()
    walk(0,-1)
    walk(0,-12)
    walk(0,-2.16)
    walk(6.42,-2.16)
    for (const z of [.39,2.38]){
      walk(6.42,z)
      walk(9.9,z)
      walk(6.42,z)
    }
    for(const [x,z] of [[2,0],[4,3],[8.2,1.38],[10.62,2],[-2.88,-.37],[5.65,-6],[-1.708,-14.36],[-1.708,-12.56]])
      expect(room.blocked(x,z),x+'/'+z).toBe(true)
    walk(6.42,-2.16)
    walk(0,-2.16)
    walk(0,5)
    expect(p.z).toBeGreaterThan(room.exit)
    const disposed=vi.fn()
    room.scene.traverse(o=>{ if(o.isReflector)o.getRenderTarget().addEventListener('dispose',disposed) })
    room.dispose()
    expect(disposed).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('the door by the passage connects the queue, book exchange and store lobby', () => {
  const ctx={fillRect(){},fillText(){},scale(){},translate(){},beginPath(){},moveTo(){},lineTo(){},arc(){},fill(){}}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>ctx})})
  const room=interior({code:'051'})
  try {
    expect(nearby(rooms,{x:135.3,z:51.3})?.code).toBe('051')
    const p = {x:-2.216,z:-20.406}
    const to = (x,z) => {
      move(p,x-p.x,z-p.z,room.blocked)
      expect([p.x,p.z]).toEqual([expect.closeTo(x,4),expect.closeTo(z,4)])
    }
    to(0,-20.406)
    to(0,-15.64)
    to(1,-15.64)
    to(1,-15.02)
    to(2.35,-15.02)
    const exchange=room.cafe.action(p,100)
    expect(exchange[0]).toContain('book')
    exchange[1]()
    expect(room.cafe.label(400)).toContain('Moshaal')
    expect(room.cafe.label(6000)).toBe('Red Door · Café')
    to(3.93,-15.02)
    to(3.93,-11.02)
    to(3.51,-10.98)
    to(3.51,-4.2)
    to(1.429,-4.2)
    to(1.17,-2.27)
    to(0,-2.16)
    expect(room.blocked(2.65,-7.4)).toBe(true)
    expect(room.blocked(2.38,-15.55)).toBe(true)
    expect(room.blocked(9.6,-18.55)).toBe(true)
    expect(room.blocked(4.8,-17.26)).toBe(false)
    expect(room.blocked(0,-19.55)).toBe(false)
  } finally {
    room.dispose()
    vi.unstubAllGlobals()
  }
})
