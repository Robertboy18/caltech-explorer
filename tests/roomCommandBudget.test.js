import { expect, test } from 'vitest'
import { enter, handle, lobby } from '../rooms/state.js'

// A repeated command number is refused, but the refusal is answered with a
// snapshot, so it has to spend the sender's allowance like any other command.
test('a replayed command number still spends the allowance', () => {
  const now = 100000
  const room = lobby(crypto.randomUUID(), now)
  const person = enter(room, room.key, null, now, true)
  handle(room, person, { type: 'race', action: 'join', command: 5 }, now)
  const left = person.budget
  for (let i = 0; i < 40; i++) handle(room, person, { type: 'race', action: 'join', command: 5 }, now)
  expect(left).toBeGreaterThan(20)
  expect(person.budget).toBeLessThan(1)
})
