// The phone screen in the room panel.
import { expect, test, vi } from 'vitest'
import { phoneTab } from '../src/gameplay/phone/view'
import { phoneCard } from '../src/gameplay/phone/card'
import { phoneClient } from '../src/gameplay/phone/client'
import { all, button, click, fakeRoot } from './matchDomRig'

const others = [
  { id: 2, name: 'Comet', away: false },
  { id: 3, name: 'Pulsar', away: false },
]
function setup(view, { isHost = false } = {}) {
  const sent = []
  const phone = phoneClient({ send: (m) => sent.push(m), news: () => {} })
  phone.sync({ off: false, contacts: [], blocked: [], ...view }, 1)
  const root = fakeRoot()
  const screen = { draft: '' }
  const paint = () => {
    root.replaceChildren()
    phoneTab(root, { phone, others, isHost, screen, repaint: paint })
  }
  paint()
  return { root, phone, sent, paint }
}
const texts = (root) => all(root).map((n) => n.own).filter(Boolean)
const actions = (sent) => sent.map((m) => `${m.action}:${m.id ?? m.on}`)

test('lists everyone with what can be done', () => {
  const { root, sent } = setup({ contacts: [{ id: 3, state: 'asked' }] })
  expect(texts(root)).toContain('Private texts with people in this room. Nothing is saved.')
  expect(texts(root)).toContain('wants to text you')
  click(button(root, 'Add'))
  click(button(root, 'Accept'))
  expect(actions(sent)).toEqual(['invite:2', 'accept:3'])
})

test('a contact opens a conversation, and a text is sent once', () => {
  const { root, phone, sent, paint } = setup({ contacts: [{ id: 2, state: 'ok' }] })
  phone.receive({ from: 2, to: 1, text: 'Hi there' })
  paint()
  click(button(root, 'Message · 1'))
  expect(texts(root)).toContain('Hi there')
  expect(phone.unread()).toBe(0)
  const form = all(root).find((n) => n.tagName === 'FORM')
  const field = all(root).find((n) => n.tagName === 'INPUT')
  field.value = 'Meet at the pond'
  field.oninput()
  form.onsubmit({ preventDefault() {} })
  // The words stay until the room sends them back, and are not sent twice.
  form.onsubmit({ preventDefault() {} })
  expect(sent).toEqual([{ type: 'phone', action: 'text', id: 2, text: 'Meet at the pond' }])
  expect(field.value).toBe('Meet at the pond')
  phone.receive({ from: 1, to: 2, text: 'Meet at the pond' })
  paint()
  expect(all(root).find((n) => n.tagName === 'INPUT').value).toBe('')
  click(button(root, '← All people'))
  expect(button(root, 'Message')).toBeTruthy()
})

test('requests sent, blocks and a removed contact', () => {
  const { root, sent } = setup({ contacts: [{ id: 2, state: 'sent' }], blocked: [3] })
  expect(texts(root)).toContain('Request sent')
  click(button(root, 'Cancel'))
  click(button(root, 'Unblock'))
  expect(actions(sent)).toEqual(['remove:2', 'unblock:3'])
})

test('the host switches phones off for everyone; then nothing can be sent', () => {
  const host = setup({}, { isHost: true })
  click(button(host.root, 'Turn phones off for everyone'))
  expect(actions(host.sent)).toEqual(['toggle:false'])
  const off = setup({ off: true, contacts: [{ id: 2, state: 'ok' }] })
  expect(texts(off.root)).toContain('The host has turned phones off.')
  expect(button(off.root, 'Add')).toBeUndefined()
  expect(button(off.root, 'Turn phones on')).toBeUndefined()
})

test('a conversation on screen counts as read, even after the panel was shut', () => {
  const { phone, paint } = setup({ contacts: [{ id: 2, state: 'ok' }] })
  phone.open(2)
  const screen = { with: 2, draft: '' }
  phone.close()
  phoneTab(fakeRoot(), { phone, others, isHost: false, screen, repaint: paint })
  phone.receive({ from: 2, to: 1, text: 'Hi' })
  expect(phone.unread()).toBe(0)
})

const submit = (root, text) => {
  const field = all(root).find((n) => n.tagName === 'INPUT')
  field.value = text
  field.oninput()
  all(root).find((n) => n.tagName === 'FORM').onsubmit({ preventDefault() {} })
}
const talk = (root) => click(button(root, 'Message'))

test('what the room would refuse is kept and explained', () => {
  const { root, sent } = setup({ contacts: [{ id: 2, state: 'ok' }] })
  talk(root)
  submit(root, 'see www.example.com')
  expect(sent).toEqual([])
  expect(texts(root)).toContain('Leave out links, email addresses, long numbers and the < and > signs.')
})

test('a half-written text stays with the person it was for', () => {
  const { root } = setup({ contacts: [{ id: 2, state: 'ok' }, { id: 3, state: 'ok' }] })
  talk(root)
  const field = all(root).find((n) => n.tagName === 'INPUT')
  field.value = 'Only for Comet'
  field.oninput()
  click(button(root, '← All people'))
  click(all(root).filter((n) => n.tagName === 'BUTTON' && n.textContent === 'Message')[1])
  expect(all(root).find((n) => n.tagName === 'INPUT').value).toBe('')
})

test('someone away cannot be texted just now', () => {
  const sent = []
  const phone = phoneClient({ send: (m) => sent.push(m), news: () => {} })
  phone.sync({ off: false, contacts: [{ id: 2, state: 'ok' }], blocked: [] }, 1)
  const root = fakeRoot()
  phoneTab(root, { phone, others: [{ id: 2, name: 'Comet', away: true }], screen: { with: 2 }, repaint() {} })
  expect(texts(root)).toContain('Comet is away. You can send when they are back.')
  submit(root, 'Hello')
  expect(sent).toEqual([])
})

test('the card for a request opens the list, where it is answered', () => {
  const screen = { with: 2 }
  const phone = { open: vi.fn() }
  const open = vi.fn(),
    dismiss = vi.fn()
  const card = (ring) => phoneCard(ring, { name: () => 'Comet', screen, phone, open, dismiss })
  const request = card({ kind: 'invite', from: 3 })
  expect(request.title).toBe('Comet wants to text you')
  request.buttons[0].press()
  expect(screen.with).toBeNull()
  expect(phone.open).not.toHaveBeenCalled()
  const text = card({ kind: 'text', from: 2 })
  expect(text.title).toBe('Comet sent you a text')
  text.buttons[0].press()
  expect(screen.with).toBe(2)
  expect(phone.open).toHaveBeenCalledWith(2)
  expect(open).toHaveBeenCalledTimes(2)
  expect(dismiss).toHaveBeenCalledTimes(2)
})

test('a conversation that drops back to the list stops counting as read', () => {
  const { phone, paint } = setup({ contacts: [{ id: 2, state: 'ok' }] })
  const screen = { with: 2, draft: '' }
  const root = fakeRoot()
  const draw = () => {
    root.replaceChildren()
    phoneTab(root, { phone, others, isHost: false, screen, repaint: paint })
  }
  draw()
  phone.sync({ off: true, contacts: [{ id: 2, state: 'ok' }], blocked: [] }, 1)
  draw()
  phone.sync({ off: false, contacts: [{ id: 2, state: 'ok' }], blocked: [] }, 1)
  phone.receive({ from: 2, to: 1, text: 'Are you there?' })
  expect(phone.unread(2)).toBe(1)
})

test('nobody away can be asked, and a muted visitor is told why nothing sends', () => {
  const away = fakeRoot()
  const phone = phoneClient({ send: () => {}, news: () => {} })
  phone.sync({ off: false, contacts: [], blocked: [] }, 1)
  phoneTab(away, { phone, others: [{ id: 2, name: 'Comet', away: true }], screen: {}, repaint() {} })
  expect(button(away, 'Add').getAttribute('disabled')).toBe('')
  const muted = fakeRoot()
  phoneTab(muted, { phone, others, quiet: true, screen: {}, repaint() {} })
  expect(texts(muted)).toContain('The host has muted you, so you cannot text.')
  expect(button(muted, 'Add')).toBeUndefined()
  // The same inside a conversation, where the Send button is.
  phone.sync({ off: false, contacts: [{ id: 2, state: 'ok' }], blocked: [] }, 1)
  const talking = fakeRoot()
  phoneTab(talking, { phone, others, quiet: true, screen: { with: 2 }, repaint() {} })
  expect(texts(talking)).toContain('The host has muted you, so you cannot text.')
})
