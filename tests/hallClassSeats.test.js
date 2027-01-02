import { stubRoomCanvas } from './roomCanvas'
import { Matrix4, Vector3 } from 'three'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { move } from '../src/gameplay/geo'
import { interior } from '../src/interiors/interiors'

const pi = Math.PI
const near = (value) => expect.closeTo(value, 4)

// The fifteen seats published before the classroom chairs, in index order.
const carrelSeats = Array.from({ length: 9 }, (_, j) => {
  const offset = j === 2 ? 0 : 0.091 * Math.sin(2.19 * j)
  const x = (j < 5 ? -9.98 : -2.74) + (j % 5) * 1.37
  return [x + offset, -6.01 + offset, -offset * 1.42]
})
const eastSeats = [
  [7.3, -3.151],
  [8.47, 1.832],
  [7.519, 4.387],
].flatMap(([x, z]) => [
  [x - 0.014, z - 0.763, pi],
  [x - 0.014, z + 0.763, 0],
])
const previous = [...carrelSeats, ...eastSeats]

const aisle = [
  ...Array.from({ length: 6 }, (_, i) => [-3.818 + 1.418 * i + 0.51, 5.395 - 1.26 * 0.242]),
  ...Array.from({ length: 5 }, (_, i) => [-3.184 + 1.395 * i + 0.51, 3.329 + 1.134 * 0.242]),
]

let room
beforeEach(() => {
  stubRoomCanvas()
  room = interior({ code: '032', base: 0 })
})
afterEach(() => {
  room.dispose()
  vi.unstubAllGlobals()
})

// Positions of every instance with these dimensions in the finished room.
function instances(width, height, depth) {
  const found = [],
    matrix = new Matrix4(),
    scale = new Vector3()
  room.scene.traverse((mesh) => {
    if (!mesh.isInstancedMesh) return
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      scale.setFromMatrixScale(matrix)
      if (scale.distanceTo(new Vector3(width, height, depth)) < 1e-4)
        found.push(new Vector3().setFromMatrixPosition(matrix))
    }
  })
  return found
}

function walk(p, x, z) {
  move(p, x - p.x, z - p.z, room.blocked)
  expect([p.x, p.z]).toEqual([near(x), near(z)])
}

test('the eleven aisle chairs follow every earlier seat index', () => {
  const { seats } = room.seating
  expect(seats).toHaveLength(previous.length + 11)
  expect(seats.slice(0, previous.length).map(({ x, z, yaw }) => [x, z, yaw])).toEqual(
    previous.map((seat) => seat.map(near)),
  )
  const added = seats.slice(previous.length)
  expect(added.map(({ x, z }) => [x, z])).toEqual(aisle.map(([x, z]) => [x, near(z)]))
  for (const seat of added) expect(seat).toMatchObject({ y: 1.228, yaw: -pi / 2, pitch: -0.04 })
})

test('each added seat is a modeled chair with its back away from the table', () => {
  const cushions = instances(0.442, 0.063, 0.42)
  const backs = instances(0.401, 0.262, 0.038)
  const at = (list, x, z) => list.some((p) => Math.hypot(p.x - x, p.z - z) < 1e-4)
  for (const [x, z] of aisle) {
    expect(at(cushions, x, z), String([x, z])).toBe(true)
    expect(at(backs, x + 0.209, z), String([x, z])).toBe(true)
  }
})

test('both rows can be reached on foot from the aisle, used and left', () => {
  const p = { ...room.spawn }
  walk(p, -5.1, p.z)
  walk(p, -5.1, 4.377)
  for (const [x, z] of aisle) {
    walk(p, x, 4.377)
    expect(room.blocked(p.x, p.z)).toBe(false)
    const sit = room.seating.action(p)
    expect(sit?.[0], String([x, z])).toBe('Sit down')
    sit[1]()
    expect([room.seating.seat.x, room.seating.seat.z]).toEqual([x, near(z)])
    const stand = room.seating.action(p)
    expect(stand[0]).toBe('Stand up')
    stand[1]()
    expect(room.seating.seat).toBeUndefined()
    expect([p.x, p.z]).toEqual([near(x), near(4.377)])
  }
  walk(p, -5.1, 4.377)
})

test('the lift and resource rooms hide names, but classroom tables do not hide seated visitors',()=>{
  for(const [x,z] of aisle){
    for(let i=1;i<40;i++){
      const t=i/40
      expect(room.blocksLabel(-5.1+(x+5.1)*t,4.377+(z-4.377)*t,1.66+.2*t)).toBe(false)
    }
    expect(room.blocksLabel(x,z,.75)).toBe(true)
    expect(room.blocked(x,z)).toBe(true)
  }
  expect(room.blocksLabel(-8,4.3,1.9)).toBe(true)
  expect(room.blocksLabel(0,2,1.9)).toBe(true)
  expect(room.blocksLabel(7.296,-.78,1.7)).toBe(true)
})
