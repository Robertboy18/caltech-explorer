import { describe, expect, it } from 'vitest'
import { arrivalBlock, staticBlock } from '../rooms/playfield'
import { enter, lobby } from '../rooms/state'
import { objectAction } from '../rooms/objects'
import { chenBenches } from '../src/world/chen/chenBenches'

const grade = 4.85

function build(ground = () => grade) {
  const boxes = [],
    seats = [],
    contacts = []
  chenBenches(
    {
      box: (...args) => boxes.push(args),
      // build.js registers the seat as the contact. A second, anonymous
      // box at that spot would prevent its own occupants sitting down.
      bench(x, z, top, length, width, yaw) {
        seats.push([x, z, top, length, width, yaw])
        contacts.push([x, z, width, length, 0, top - 0.65, top + 0.05])
      },
      contacts: { box: (...args) => contacts.push(args) },
    },
    ground,
  )
  return { boxes, seats, contacts }
}

const xs = [-163.65, -165.12, -166.59, -168.06, -169.53, -171]
const zs = [-269.68, -268.12, -269.68, -268.12, -269.68, -268.12]

describe('Chen passage benches', () => {
  it('registers six staggered north-south seats from east to west', () => {
    const { seats } = build()
    expect(seats).toHaveLength(6)
    for (const [i, [x, z, top, length, width, angle]] of seats.entries()) {
      expect(x).toBeCloseTo(xs[i])
      expect(z).toBeCloseTo(zs[i])
      expect(top).toBeCloseTo(grade + 0.4)
      expect([length, width, angle]).toEqual([2.35, 0.49, Math.PI / 2])
    }
  })

  it('draws one pale slab per seat, reaching grade', () => {
    const { boxes } = build()
    expect(boxes).toHaveLength(6)
    for (const [i, [x, y, z, w, h, d, color]] of boxes.entries()) {
      expect([x, z]).toEqual([expect.closeTo(xs[i]), expect.closeTo(zs[i])])
      expect([w, d, color]).toEqual([0.49, 2.35, '#ddd9cf'])
      expect(y + h / 2).toBeCloseTo(grade + 0.4)
      expect(y - h / 2).toBeLessThan(grade)
    }
  })

  it('matches each contact to its slab and leaves the east walk open', () => {
    const { contacts } = build()
    expect(contacts).toHaveLength(6)
    for (const [i, [x, z, w, d, angle, low, high]] of contacts.entries()) {
      expect([x, z]).toEqual([expect.closeTo(xs[i]), expect.closeTo(zs[i])])
      expect([w, d, angle]).toEqual([0.49, 2.35, 0])
      expect(low).toBeLessThan(grade)
      expect(high).toBeCloseTo(grade + 0.45)
      expect(x + w / 2).toBeLessThan(-162.74 - 0.6)
    }
  })

  it('seats each slab on the ground beneath it', () => {
    const ground = (x, z) => grade + 0.01 * (x + 167) + 0.02 * (z + 269)
    const { seats } = build(ground)
    for (const [x, z, top] of seats) expect(top).toBeCloseTo(ground(x, z) + 0.4)
  })
})

it('synchronizes all six seats and permits through travel in each gap', () => {
  const room = lobby(crypto.randomUUID(), 0)
  const a = enter(room, room.key, null, 0),
    b = enter(room, room.key, null, 0)
  let serial = 0
  for (const [x, z, y] of build().seats) {
    a.pose = b.pose = { room: '', x: x + 0.73, z, y: y - 0.4, pitch: 0, yaw: 0, mode: 0 }
    expect(objectAction(room, a, { action: 'sit', x, z, serial: ++serial }, serial * 1000)).toBe(
      true,
    )
    expect(objectAction(room, b, { action: 'sit', x, z, serial: ++serial }, serial * 1000)).toBe(
      false,
    )
    expect(room.world.objects.seats[a.id]).toMatchObject({
      x: expect.closeTo(x),
      z: expect.closeTo(z),
    })
    expect(objectAction(room, a, { action: 'stand' }, serial * 1000)).toBe(true)
    expect(staticBlock(x, z)).toBe(true)
    for (const bike of [false, true]) {
      expect(arrivalBlock(x, z, bike)).toBe(true)
      for (let row = 0; row < 55; row++) {
        expect(arrivalBlock(x + 0.735, -272 + row * 0.1, bike), x + ' ' + row).toBe(false)
      }
    }
  }
})
