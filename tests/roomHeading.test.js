// Where a cart is going, as the room keeps it for whoever rides along.
import { expect, test } from 'vitest'
import { lobby, enter, leave, handle, snapshot } from '../rooms/state'
import { parseInvite, validCommand } from '../src/together/protocol'

const now = 100000
function ride() {
  const { key } = parseInvite(crypto.randomUUID() + '.' + crypto.randomUUID())
  const s = lobby(key, now)
  const people = Array.from({ length: 3 }, () => enter(s, key, null, now))
  const cart = s.carts[0]
  people.forEach((p) => (p.pose = { x: cart.x, y: 1, z: cart.z, yaw: 0, pitch: 0, mode: 0, room: '' }))
  const [driver, rider, other] = people
  handle(s, driver, { type: 'board', index: 0, seat: 'driver' }, now)
  handle(s, rider, { type: 'board', index: 0, seat: 'passenger' }, now)
  const say = (p, to) => handle(s, p, { type: 'heading', to }, now)
  return { s, driver, rider, other, say, shown: () => snapshot(s).carts[0].to }
}

test('only the driver says where the cart is going', () => {
  const { say, shown, driver, rider, other } = ride()
  expect(say(rider, 'beckman')).toBeUndefined()
  expect(say(other, 'beckman')).toBeUndefined()
  expect(shown()).toBeUndefined()
  expect(say(driver, 'beckman')).toEqual({ save: true })
  expect(shown()).toBe('beckman')
})

test('only a listed place is kept, and saying the same again changes nothing', () => {
  const { say, shown, driver } = ride()
  expect(say(driver, 'my-house')).toBeUndefined()
  expect(say(driver, 'constructor')).toBeUndefined()
  say(driver, 'beckman')
  expect(say(driver, 'beckman')).toBeUndefined()
  expect(say(driver, null)).toEqual({ save: true })
  expect(shown()).toBeUndefined()
})

test('the place is forgotten when the driver parks or leaves', () => {
  const first = ride()
  first.say(first.driver, 'beckman')
  handle(first.s, first.driver, { type: 'park' }, now)
  expect(first.shown()).toBeUndefined()
  const second = ride()
  second.say(second.driver, 'beckman')
  leave(second.s, second.driver, now, true)
  expect(second.shown()).toBeUndefined()
})

test('a passenger getting out leaves the place with the driver', () => {
  const { s, say, shown, driver, rider } = ride()
  say(driver, 'beckman')
  handle(s, rider, { type: 'park' }, now)
  expect(shown()).toBe('beckman')
})

test('the command carries a place key or nothing, never words', () => {
  const ok = (to) => validCommand({ type: 'heading', to, command: 1 })
  expect(ok('beckman')).toBe(true)
  expect(ok(null)).toBe(true)
  for (const to of [undefined, 7, 'Meet me at 5', 'x'.repeat(33), ['beckman']]) expect(ok(to)).toBe(false)
})
