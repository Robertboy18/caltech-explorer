// The phone's memory on this device: contacts from the room, texts until the
// page or the room goes, and what is still unread.
import { expect, test, vi } from 'vitest'
import { phoneClient } from '../src/gameplay/phone/client'

const view = (extra) => ({ type: 'phone', off: false, contacts: [{ id: 2, state: 'ok' }], blocked: [], ...extra })

function setup() {
  const send = vi.fn()
  const news = vi.fn()
  const phone = phoneClient({ send, news })
  phone.sync(view(), 1)
  return { phone, send, news }
}

test('texts gather by person, mine and theirs, unread until opened', () => {
  const { phone, news } = setup()
  phone.receive({ from: 2, to: 1, text: 'Hi' })
  phone.receive({ from: 1, to: 2, text: 'Hello' })
  expect(phone.messages(2)).toEqual([
    { mine: false, text: 'Hi' },
    { mine: true, text: 'Hello' },
  ])
  expect(phone.unread()).toBe(1)
  expect(news).toHaveBeenCalledWith({ kind: 'text', from: 2 })
  phone.open(2)
  expect(phone.unread()).toBe(0)
  phone.receive({ from: 2, to: 1, text: 'Still there?' })
  expect(phone.unread()).toBe(0)
  phone.close()
  phone.receive({ from: 2, to: 1, text: 'Bye' })
  expect(phone.unread(2)).toBe(1)
})

test('a new request is news once', () => {
  const { phone, news } = setup()
  const asked = view({ contacts: [{ id: 3, state: 'asked' }] })
  phone.sync(asked, 1)
  phone.sync(asked, 1)
  expect(news.mock.calls.filter(([n]) => n.kind === 'asked')).toEqual([[{ kind: 'asked', from: 3 }]])
  expect(phone.unread()).toBe(1)
})

test('a removed contact takes its texts with it', () => {
  const { phone } = setup()
  phone.receive({ from: 2, to: 1, text: 'Hi' })
  phone.sync(view({ contacts: [] }), 1)
  expect(phone.messages(2)).toEqual([])
  expect(phone.unread()).toBe(0)
})

test('keeps only the latest fifty texts with anyone', () => {
  const { phone } = setup()
  for (let i = 0; i < 60; i++) phone.receive({ from: 2, to: 1, text: String(i) })
  expect(phone.messages(2)).toHaveLength(50)
  expect(phone.messages(2)[0].text).toBe('10')
})

test('leaving the room empties the phone', () => {
  const { phone } = setup()
  phone.receive({ from: 2, to: 1, text: 'Hi' })
  phone.clear()
  expect(phone.state()).toEqual({ off: false, contacts: [], blocked: [] })
  expect(phone.messages(2)).toEqual([])
})

test('controls send phone commands', () => {
  const { phone, send } = setup()
  phone.invite(2)
  phone.accept(2)
  phone.remove(2)
  phone.block(2)
  phone.unblock(2)
  phone.text(2, 'Hi')
  phone.toggle(false)
  expect(send.mock.calls.map(([m]) => m)).toEqual([
    { type: 'phone', action: 'invite', id: 2 },
    { type: 'phone', action: 'accept', id: 2 },
    { type: 'phone', action: 'remove', id: 2 },
    { type: 'phone', action: 'block', id: 2 },
    { type: 'phone', action: 'unblock', id: 2 },
    { type: 'phone', action: 'text', id: 2, text: 'Hi' },
    { type: 'phone', action: 'toggle', on: false },
  ])
})

test('someone who has left the room takes their unread texts along', () => {
  const { phone } = setup()
  phone.receive({ from: 2, to: 1, text: 'Hi' })
  phone.present([1, 3])
  expect(phone.unread()).toBe(0)
  expect(phone.messages(2)).toEqual([])
})

test('with phones off nothing waits to be answered', () => {
  const { phone } = setup()
  phone.sync(view({ off: true, contacts: [{ id: 3, state: 'asked' }] }), 1)
  expect(phone.unread()).toBe(0)
})

test('news stops waiting once it is dealt with', () => {
  const { phone } = setup()
  phone.receive({ from: 2, to: 1, text: 'Hi' })
  expect(phone.pending({ kind: 'text', from: 2 })).toBe(true)
  phone.open(2)
  expect(phone.pending({ kind: 'text', from: 2 })).toBe(false)
  phone.sync(view({ contacts: [{ id: 3, state: 'asked' }] }), 1)
  expect(phone.pending({ kind: 'asked', from: 3 })).toBe(true)
  phone.sync(view({ contacts: [{ id: 3, state: 'ok' }] }), 1)
  expect(phone.pending({ kind: 'asked', from: 3 })).toBe(false)
})

test('a refused text can be sent again after a moment', () => {
  let time = 0
  const send = vi.fn()
  const phone = phoneClient({ send, news: () => {}, now: () => time })
  phone.sync(view(), 1)
  expect(phone.text(2, 'Hi')).toBe('sent')
  time = 500
  expect(phone.text(2, 'Hi')).toBe('waiting')
  time = 1500
  expect(phone.text(2, 'Hi')).toBe('sent')
})
