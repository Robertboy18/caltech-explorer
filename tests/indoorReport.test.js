import { test, expect, vi } from 'vitest'
import { gymPlan } from '../src/world/braun/braunCourt'
import { housePlan } from '../src/world/baxter/ramoHouse'
import { restoreSeat } from '../src/gameplay/seating'
import { cafe } from '../src/gameplay/cafe'

vi.mock('../src/app/ui', () => ({ $: () => null, modal() {}, dialog: {} }))
const { viewLink, parseView } = await import('../src/app/report')

function roundTrip(view) {
  const url = new URL(viewLink('https://example.org/?photo=1#inside-051', view))
  expect(url.search).toBe('?photo=1')
  return parseView(url.hash)
}

test('indoor views preserve local coordinates, orientation and entrance', () => {
  for (const [room, entry] of [['051', 'patio'], ['052', 'porch'], ['ramo', 'east'], ['building-542', 'main']]) {
    const pose = { room, entry, x: -2.216, z: -20.406, pitch: -0.21, yaw: 1.5 }
    expect(roundTrip({ ...pose, yaw: pose.yaw + Math.PI * 6 })).toEqual(pose)
  }
})

test('indoor reports reject malformed poses, invalid entrances and off-map views', () => {
  for (const hash of [
    '051,porch,0,0,0,0', '003,patio,0,0,0,0', '051,main,0,0,0,0,1',
    'ramo,east,0,0,0,0,1,Infinity', '051,main,0,0,0,1.6', '052,main,0,0,4,0',
    '051,main,999,0,0,0', '051,main,,0,0,0', '<a>,main,0,0,0,0',
  ]) expect(parseView('#room=' + hash)).toBeUndefined()
})

test('bleacher and auditorium links resolve a real seat with room to stand', () => {
  const house = housePlan()
  const chair = house.chairs[0]
  for (const [room, current, x, z] of [
    ['003', gymPlan(), 10, 12.73],
    ['ramo', house, chair.x, chair.z - 0.417],
  ]) {
    const { seating } = current
    expect(current.blocked(x, z)).toBe(false)
    seating.action({ x, z })[1]()
    const seat = seating.seat
    expect(seat).toBeDefined()
    const pose = roundTrip({ room, entry: 'main', x, z, seat, yaw: 0, pitch: 0 })
    seating.stand()
    restoreSeat(seating, pose, pose.seat)
    expect(seating.seat).toEqual(seat)
    seating.stand()
    restoreSeat(seating, pose, { x: 33, z: 0 })
    expect(seating.seat).toBeUndefined()
  }
})

test('a chair link cannot place an order at the register', () => {
  const counter = cafe([])
  restoreSeat(counter, { x: 3, z: -4 }, { x: 3, z: -4 })
  expect(counter.service(performance.now())).toBeNull()
})
