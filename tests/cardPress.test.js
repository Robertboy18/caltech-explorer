// Buttons on the cards act on the pointer: wherever on the button it lands.
import { expect, test, vi } from 'vitest'
import { pressable } from '../src/matchPlay/cardDom'
import { inviteCard } from '../src/matchPlay/inviteCard'
import { button, event, fakeRoot } from './matchDomRig'

function wide() {
  const finish = vi.fn()
  const abort = vi.fn()
  const node = pressable(
    { setPointerCapture() {}, getBoundingClientRect: () => ({ left: 10, top: 20, width: 262, height: 44 }) },
    { finish, abort },
  )
  const press = (x, y) => {
    node.onpointerdown(event({ pointerId: 1, clientX: x, clientY: y }))
    node.onpointerup(event({ pointerId: 1, clientX: x, clientY: y }))
  }
  return { press, finish, abort }
}

test('a press anywhere on a wide button counts', () => {
  const { press, finish, abort } = wide()
  for (const x of [12, 70, 141, 210, 270]) press(x, 42)
  expect(finish).toHaveBeenCalledTimes(5)
  expect(abort).not.toHaveBeenCalled()
})

test('a finger that slid well off the button thinks better of it', () => {
  const { press, finish, abort } = wide()
  press(310, 42)
  press(141, 110)
  expect(finish).not.toHaveBeenCalled()
  expect(abort).toHaveBeenCalledTimes(2)
})

test('a button that has just replaced another ignores a second tap', () => {
  let time = 1000
  const root = fakeRoot()
  const card = inviteCard(root, { id: 'x', now: () => time })
  const start = vi.fn()
  const quit = vi.fn()
  const show = (label, press) =>
    card.show({ key: label, title: 'Race', lines: [], buttons: [{ label, press }] })
  const tap = (label) => {
    const made = button(root, label)
    made.setPointerCapture = () => {}
    made.getBoundingClientRect = () => ({ left: 0, top: 0, width: 262, height: 44 })
    for (const kind of ['onpointerdown', 'onpointerup'])
      made[kind](event({ pointerId: 1, clientX: 100, clientY: 20 }))
  }
  show('Start', start)
  tap('Start')
  expect(start).toHaveBeenCalledOnce()
  time += 100
  show('Quit', quit)
  tap('Quit')
  expect(quit).not.toHaveBeenCalled()
  time += 400
  tap('Quit')
  expect(quit).toHaveBeenCalledOnce()
})

// Another player's action can change the card just as someone goes to press it.
test('a card that changed by itself answers at once', () => {
  let time = 1000
  const root = fakeRoot()
  const card = inviteCard(root, { id: 'x', now: () => time })
  const catchUp = vi.fn()
  const show = (label, press) =>
    card.show({ key: label, title: 'Tour', lines: [], buttons: [{ label, press }] })
  const tap = (label) => {
    const made = button(root, label)
    made.setPointerCapture = () => {}
    made.getBoundingClientRect = () => ({ left: 0, top: 0, width: 262, height: 44 })
    for (const kind of ['onpointerdown', 'onpointerup'])
      made[kind](event({ pointerId: 1, clientX: 100, clientY: 20 }))
  }
  show('Join tour', () => {})
  tap('Join tour')
  time += 1000
  show('Catch up', catchUp)
  time += 100
  tap('Catch up')
  expect(catchUp).toHaveBeenCalledOnce()
})
