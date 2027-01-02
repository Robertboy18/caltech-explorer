// Private texts in a room: both agree first, nothing is kept, the host can
// switch phones off, and a block is never shown to the person blocked.
import { expect, test } from 'vitest'
import { lobby, enter, leave, handle, snapshot, persist } from '../rooms/state'
import { phoneView } from '../rooms/phone'
import { parseInvite, validCommand, cleanText } from '../src/together/protocol'

const now = 100000
function setup() {
  const { key } = parseInvite(crypto.randomUUID() + '.' + crypto.randomUUID())
  const s = lobby(key, now)
  const [a, b, c] = [0, 1, 2].map(() => enter(s, key, null, now))
  let time = now
  const send = (p, msg) => handle(s, p, { type: 'phone', ...msg }, (time += 1000))
  return { s, a, b, c, send }
}
const contacts = (s, p) => phoneView(s, p.id).contacts

test('two people become contacts only when both agree', () => {
  const { s, a, b, c, send } = setup()
  expect(send(a, { action: 'invite', id: b.id })).toEqual({ save: true, phones: [a.id, b.id] })
  expect(contacts(s, a)).toEqual([{ id: b.id, state: 'sent' }])
  expect(contacts(s, b)).toEqual([{ id: a.id, state: 'asked' }])
  expect(contacts(s, c)).toEqual([])
  expect(send(a, { action: 'accept', id: b.id })).toBeUndefined()
  send(b, { action: 'accept', id: a.id })
  expect(contacts(s, a)).toEqual([{ id: b.id, state: 'ok' }])
  send(b, { action: 'remove', id: a.id })
  expect(contacts(s, a)).toEqual([])
})

test('asking someone who already asked you accepts', () => {
  const { s, a, b, send } = setup()
  send(a, { action: 'invite', id: b.id })
  send(b, { action: 'invite', id: a.id })
  expect(contacts(s, a)).toEqual([{ id: b.id, state: 'ok' }])
})

test('a text goes only to the two of them, and is never stored', () => {
  const { s, a, b, c, send } = setup()
  expect(send(a, { action: 'text', id: b.id, text: 'Hi' })).toBeUndefined()
  send(a, { action: 'invite', id: b.id })
  expect(send(a, { action: 'text', id: b.id, text: 'Hi' })).toBeUndefined()
  send(b, { action: 'accept', id: a.id })
  expect(send(a, { action: 'text', id: b.id, text: '  Meet by the pond  ' })).toEqual({
    event: { type: 'text', from: a.id, to: b.id, text: 'Meet by the pond' },
    to: [a.id, b.id],
  })
  expect(send(c, { action: 'text', id: a.id, text: 'Hi' })).toBeUndefined()
  for (const bad of ['', ' ', 'x'.repeat(101), 'see www.example.com', 'mail me@x.org', 'call 626 395 6811', '<b>'])
    expect(send(a, { action: 'text', id: b.id, text: bad }), bad).toBeUndefined()
  expect(JSON.stringify(persist(s, now))).not.toContain('Meet by the pond')
  expect(JSON.stringify(snapshot(s))).not.toContain('phone')
})

test('a block ends the link, and the blocked person cannot tell', () => {
  const { s, a, b, send } = setup()
  send(a, { action: 'invite', id: b.id })
  send(b, { action: 'accept', id: a.id })
  send(b, { action: 'block', id: a.id })
  expect(contacts(s, a)).toEqual([])
  expect(phoneView(s, b.id).blocked).toEqual([a.id])
  expect(phoneView(s, a.id).blocked).toEqual([])
  // Nothing on the blocker's phone changes, so only the asker hears anything.
  // After the wait that follows any request.
  const again = handle(s, a, { type: 'phone', action: 'invite', id: b.id }, now + 20000)
  expect(again).toEqual({ save: true, phones: [a.id] })
  expect(contacts(s, a)).toEqual([{ id: b.id, state: 'sent' }])
  expect(contacts(s, b)).toEqual([])
  expect(send(a, { action: 'text', id: b.id, text: 'Hi' })).toBeUndefined()
  expect(send(b, { action: 'invite', id: a.id })).toBeUndefined()
  send(b, { action: 'unblock', id: a.id })
  expect(contacts(s, b)).toEqual([{ id: a.id, state: 'asked' }])
})

test('the host can switch phones off; muted visitors cannot text', () => {
  const { s, a, b, send } = setup()
  send(a, { action: 'invite', id: b.id })
  send(b, { action: 'accept', id: a.id })
  expect(send(b, { action: 'toggle', on: false })).toBeUndefined()
  send(a, { action: 'toggle', on: false })
  expect(phoneView(s, b.id).off).toBe(true)
  expect(send(b, { action: 'text', id: a.id, text: 'Hi' })).toBeUndefined()
  expect(send(b, { action: 'invite', id: a.id })).toBeUndefined()
  send(a, { action: 'toggle', on: true })
  handle(s, a, { type: 'mute', id: b.id, on: true }, now + 20000)
  expect(send(b, { action: 'text', id: a.id, text: 'Hi' })).toBeUndefined()
})

test('leaving forgets the links and blocks', () => {
  const { s, a, b, c, send } = setup()
  send(a, { action: 'invite', id: b.id })
  send(c, { action: 'block', id: b.id })
  leave(s, b, now + 9000, true)
  expect(contacts(s, a)).toEqual([])
  expect(phoneView(s, c.id).blocked).toEqual([])
})

test('the room takes only well-formed phone commands', () => {
  const good = [
    { action: 'invite', id: 2 }, { action: 'accept', id: 2 }, { action: 'remove', id: 2 },
    { action: 'block', id: 2 }, { action: 'unblock', id: 2 }, { action: 'text', id: 2, text: 'Hi' },
    { action: 'toggle', on: false },
  ]
  const bad = [
    { action: 'invite' }, { action: 'invite', id: 0 }, { action: 'text', id: 2 },
    { action: 'text', id: 2, text: 'x'.repeat(201) }, { action: 'toggle' }, { action: 'call', id: 2 },
  ]
  for (const msg of good) expect(validCommand({ type: 'phone', ...msg }), JSON.stringify(msg)).toBe(true)
  for (const msg of bad) expect(validCommand({ type: 'phone', ...msg }), JSON.stringify(msg)).toBe(false)
})

test('a block or unblock with nothing between them tells only the one who did it', () => {
  const { a, b, send } = setup()
  expect(send(b, { action: 'block', id: a.id })).toEqual({ save: true, phones: [b.id] })
  expect(send(b, { action: 'unblock', id: a.id })).toEqual({ save: true, phones: [b.id] })
})

test('a request taken back cannot be raised again at once', () => {
  const { s, a, b } = setup()
  const at = (msg, time, from = a) => handle(s, from, { type: 'phone', ...msg }, time)
  at({ action: 'invite', id: b.id }, now)
  at({ action: 'remove', id: b.id }, now + 500)
  // Only the one asking hears why, and nothing is changed or saved.
  expect(at({ action: 'invite', id: b.id }, now + 1000)).toEqual({
    event: { type: 'notice', text: 'Wait a moment before asking them again.' },
    to: [a.id],
  })
  expect(contacts(s, b)).toEqual([])
  expect(at({ action: 'invite', id: b.id }, now + 11000)).toBeDefined()
  // Saying yes is never held back.
  at({ action: 'invite', id: a.id }, now + 11500, b)
  expect(contacts(s, a)).toEqual([{ id: b.id, state: 'ok' }])
})

// A compound emoji holds a zero-width joiner, which is otherwise not allowed.
test('compound emoji may be sent, and hidden joiners between letters may not', () => {
  for (const good of ['shrug \u{1F937}\u200D\u2640\uFE0F', 'family \u{1F468}\u200D\u{1F469}\u200D\u{1F467}', 'wave \u{1F44B}\u{1F3FD}'])
    expect(cleanText(good), good).toBe(good)
  for (const bad of ['a\u200Db', 'www\u200D.example', 'see <b>', 'a > b'])
    expect(cleanText(bad), bad).toBeUndefined()
})
