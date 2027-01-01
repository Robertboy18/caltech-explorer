import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { roomKit } from '../src/interiors/roomKit'
import { seating } from '../src/gameplay/seating'
import { hameetmanSpaces } from '../src/world/hameetman/hameetmanRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

// Flood from the entry using roomKit's actual padded footprints. A chair
// behind a table can only be used if it is nearest at some reachable point.
function explore(kit) {
  const { w, d, seats, blocked } = kit
  const space = seating(seats)
  const reachableSeats = new Set()
  const visited = new Set()
  const queue = [[0, 0]]
  let minZ = Infinity
  for (let i = 0; i < queue.length; i++) {
    const [a, b] = queue[i]
    const x = a / 5, z = d - 1.2 + b / 5
    const key = a + 200 * b
    if (visited.has(key)) continue
    visited.add(key)
    if (Math.abs(x) > w - .35 || Math.abs(z) > d - .32 || blocked(x, z)) continue
    const seat = space.action({ x, z })?.[2]
    if (seat) reachableSeats.add(seat)
    minZ = Math.min(minZ, z)
    queue.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1])
  }
  expect(seats.filter(s => !reachableSeats.has(s))).toEqual([])
  return minZ
}

test('the café remains separate from nine Hameetman destinations', () => {
  expect(Object.keys(hameetmanSpaces).map(Number)).toEqual([1,2,3,4,5,6,7,8,9])
  expect(hameetmanSpaces[8][0]).toContain('Frautschi')
})

test.each([1,2,3,4,5,6,7,8,9])('space %i has a clear exit, reachable seating and bounded rendering', level => {
  const [, w, d, h, build] = hameetmanSpaces[level]
  const kit = { ...roomKit(31466), w, d, h, dayPanes: [] }
  try {
    const features = build(kit)
    expect(kit.blocked(0, d - .52)).toBe(false)
    for (const x of [-.5, 0, .5])
      for (let z = d - 1.2; z < d - .32; z += .1) expect(kit.blocked(x, z)).toBe(false)
    if (level === 9) {
      expect(kit.blocked(0, -2)).toBe(true)
      expect(features.ramp(0, -2)).toBeLessThan(-1)
      expect(features.ramp(0, d - 1.2)).toBe(0)
    }
    if (level === 1) expect(kit.blocked(0, 0)).toBe(false)
    if ([2,3,5,6,7,8,9].includes(level)) expect(kit.seats.length).toBeGreaterThan(0)
    expect(explore(kit)).toBeLessThan(-d + 1.6)
    for (const seat of kit.seats) expect(kit.blocked(seat.x, seat.z)).toBe(true)
    kit.finish()
    expect(kit.assembly.children.length).toBeLessThan(30)
    for (const mesh of kit.assembly.children) {
      if (mesh.isInstancedMesh) expect(mesh.instanceMatrix.array.every(Number.isFinite)).toBe(true)
    }
  } finally {
    kit.dispose()
  }
})

test('club glazing faces an indoor hall, stays lit after dark and protects the quiet room', () => {
  for (const level of [4, 5, 6, 7]) {
    const [, w, d, h, build] = hameetmanSpaces[level]
    const kit = { ...roomKit(31466), w, d, h, dayPanes: [] }
    try {
      const room = build(kit)
      expect(room.customDoor).toBe(true)
      expect(kit.dayPanes).toHaveLength(0)
      kit.finish()
      expect(Boolean(kit.assembly.getObjectByName('box glass'))).toBe(level !== 4)
    } finally {
      kit.dispose()
    }
  }
})

test('rear multipurpose glazing leaves a clear threshold and the landing has a tall side light', () => {
  for (const level of [2, 9]) {
    const [, w, d, h, build] = hameetmanSpaces[level]
    const kit = { ...roomKit(31466), w, d, h, dayPanes: [] }
    try {
      build(kit)
      if (level === 2) {
        const back = kit.dayPanes.filter(p => p.position.z > d - .2)
        expect(back.some(p => p.position.x < 0)).toBe(true)
        expect(back.some(p => p.position.x > 0)).toBe(true)
        for (const pane of back) {
          expect(Math.abs(pane.position.x) - pane.geometry.parameters.width / 2).toBeGreaterThan(1.16)
        }
      } else {
        const side = kit.dayPanes.find(p => p.position.x > w - .2)
        expect(side?.geometry.parameters.height).toBeGreaterThan(2)
        expect(side?.geometry.parameters.width).toBeLessThan(.7)
      }
    } finally {
      kit.dispose()
    }
  }
})

function photograph(level, check) {
  const [,w,d,h,build] = hameetmanSpaces[level]
  const kit = { ...roomKit(31466), w,d,h,dayPanes:[] }
  const boxes = [], fixture = kit.fixture
  kit.fixture = (x,z,yaw) => {
    const f = fixture(x,z,yaw)
    const box = f.box
    f.box = (...part) => {
      boxes.push({x,z,part})
      box(...part)
    }
    return f
  }
  try {
    check(kit,build(kit),boxes)
  } finally {
    kit.dispose()
  }
}

test('220 has two banks of four side lights and no permanent video projector', () => {
  photograph(2,(kit,room,boxes)=>{
    for (const side of [-1,1]) {
      const frames = boxes.filter(({x,z,part}) => x===-kit.w && side*z>0 &&
        part[4]>2.7 && part[7]==='metal')
      expect(frames).toHaveLength(5)
    }
    kit.finish()
    let fixture = false
    kit.assembly.traverse(mesh=>{
      if (!mesh.isInstancedMesh) return
      const {array} = mesh.instanceMatrix
      for (let i=0;i<mesh.count;i++) {
        const p = 16*i
        if (Math.abs(array[p+12])<.05 && Math.abs(array[p+14]+2.3)<.01 &&
            Math.abs(array[p+13]-3.45)<.04) fixture = true
      }
    })
    expect(fixture).toBe(false)
  })
})

test('210 has four blue chairs along each edge of the conference table', () => {
  photograph(3,kit=>{
    const chairs = kit.seats.filter(s=>s.y===1.2)
    expect(chairs).toHaveLength(16)
    for(const s of [-1,1]){
      expect(chairs.filter(q=>s*q.x>1.8)).toHaveLength(4)
      expect(chairs.filter(q=>s*q.z>2)).toHaveLength(4)
    }
  })
})

test.each([5,6,7])('club layout %d has facing pairs, a clear aisle and a glass door at the side', level => {
  photograph(level,(k,room)=>{
    const forward = k.seats.filter(s=>s.yaw===0), back = k.seats.filter(s=>s.yaw===Math.PI)
    expect(forward.length).toBeGreaterThanOrEqual(4)
    expect(back).toHaveLength(forward.length)
    expect(room.spawn.x).toBeLessThan(-1.4)
    expect(room.leaveAt(room.spawn)).toBe(false)
    for(let z=k.d-1.2;z<=k.d-.3;z+=.05)
      expect(k.blocked(room.spawn.x,z)).toBe(false)
    expect(room.leaveAt({x:room.spawn.x,z:k.d-.37})).toBe(true)
    expect(room.leaveAt({x:0,z:k.d-.37})).toBe(false)
    const [x,z,r] = room.exitZone
    expect(room.leaveAt({x:x+r-.01,z:z+.01})).toBe(true)
    expect(room.leaveAt({x:x+r+.01,z:z+.01})).toBe(false)
  })
})
