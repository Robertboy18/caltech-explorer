import { test, expect } from 'vitest'
import { benchInReach, benchSide } from '../src/gameplay/benchReach'
import { createContacts } from '../src/gameplay/contacts'

// Faces south (+z), like the benches on the north side of Olive Walk.
const seat = { x: 10, z: 20, y: 0.5, w: 2, d: 0.6, yaw: 0 }
const open = () => false

test('a free-standing bench can be taken from the front, the back and either end', () => {
  expect(benchSide(seat, 10, 21)).toBeGreaterThan(0)
  expect(benchSide(seat, 10, 19)).toBeLessThan(0)
  for (const [x, z] of [
    [10, 21],
    [10, 19],
    [11.4, 20],
    [8.6, 20],
    [10.8, 19.2],
  ])
    expect(benchInReach([seat], { x, z }, 0, 1.65, open), String([x, z])).toBe(seat)
  expect(benchInReach([seat], { x: 10, z: 17.9 }, 0, 1.65, open)).toBeUndefined()
  // A seat on a raised landing is out of reach from the path below.
  expect(benchInReach([seat], { x: 10, z: 19 }, -0.7, 1.65, open)).toBeUndefined()
})

test('a wall behind the bench leaves only the front, and the bench never blocks itself', () => {
  const contacts = createContacts()
  contacts.box(seat.x, seat.z, seat.w, seat.d, seat.yaw, seat.y - 0.65, seat.y + 0.05, seat)
  contacts.box(10, 19.45, 6, 0.2, 0, -0.2, 2.6)
  const obstacle = (x, z, y) => contacts.hits(x, z, 0.22, y, y + 0.12)
  expect(benchInReach([seat], { x: 10, z: 21 }, 0, 1.65, obstacle)).toBe(seat)
  expect(benchInReach([seat], { x: 10, z: 18.9 }, 0, 1.65, obstacle)).toBeUndefined()
  expect(benchInReach([seat], { x: 11, z: 18.95 }, 0, 1.65, obstacle)).toBeUndefined()
  // The ends stay open beside the same wall.
  expect(benchInReach([seat], { x: 11.45, z: 20.05 }, 0, 1.65, obstacle)).toBe(seat)
})

test('the nearest reachable Chen bench wins where the interaction radii overlap',()=>{
  const north={x:-163.65,z:-269.68,y:5.25,w:2.35,d:.49,yaw:Math.PI/2}
  const south={...north,x:-165.12,z:-268.12}
  const lane={x:-164.48,z:-268.48}
  for(const benches of [[north,south],[south,north]]) {
    expect(benchInReach(benches,lane,4.85,1.65,open)).toBe(south)
    expect(benchInReach(benches,lane,4.85,.6,open)).toBeUndefined()
  }
  // The closer seat is out of reach if it belongs to a different floor.
  expect(benchInReach([{...south,y:1},north],lane,4.85,1.65,open)).toBe(north)
})
