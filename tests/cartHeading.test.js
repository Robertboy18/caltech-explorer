// The visitor's side: tell a passenger where we are going, and show it to them.
import { expect, test } from 'vitest'
import { cartHeading } from '../src/gameplay/vehicles/heading'

const beckman = { slug: 'beckman', name: 'Beckman Auditorium' }
function setup() {
  const sent = []
  let place = beckman,
    open = true
  const heading = cartHeading({
    send: (msg) => open && sent.push(msg) > 0,
    destination: () => place,
  })
  return {
    sent,
    heading,
    go: (next) => (place = next),
    link: (up) => (open = up),
  }
}
const cart = (extra) => ({ driver: 1, passenger: 2, ...extra })

test('the driver shares the place once, and again only when it changes', () => {
  const { sent, heading, go } = setup()
  heading.update(cart(), 1)
  heading.update(cart(), 1)
  heading.update(cart({ to: 'beckman' }), 1)
  expect(sent).toEqual([{ type: 'heading', to: 'beckman' }])
  go({ slug: 'red-door', name: 'Red Door Café' })
  heading.update(cart({ to: 'beckman' }), 1)
  // Changing back before the room has answered is still said.
  go(beckman)
  heading.update(cart({ to: 'beckman' }), 1)
  expect(sent.map((m) => m.to)).toEqual(['beckman', 'red-door', 'beckman'])
})

test('nothing is shared with an empty seat beside the driver', () => {
  const { sent, heading } = setup()
  heading.update(cart({ passenger: null }), 1)
  expect(sent).toEqual([])
  heading.update(cart(), 1)
  expect(sent).toEqual([{ type: 'heading', to: 'beckman' }])
  heading.update(cart({ passenger: null, to: 'beckman' }), 1)
  expect(sent.at(-1)).toEqual({ type: 'heading', to: null })
})

test('ending the trip clears it, and a place the room does not list is not sent', () => {
  const { sent, heading, go } = setup()
  heading.update(cart(), 1)
  go(undefined)
  heading.update(cart({ to: 'beckman' }), 1)
  expect(sent.at(-1)).toEqual({ type: 'heading', to: null })
  go({ name: 'A pin of my own' })
  heading.update(cart(), 1)
  expect(sent).toHaveLength(2)
})

test('a message that could not be sent is tried again', () => {
  const { sent, heading, link } = setup()
  link(false)
  heading.update(cart(), 1)
  link(true)
  heading.update(cart(), 1)
  expect(sent).toEqual([{ type: 'heading', to: 'beckman' }])
})

test('a tour stop is shared by its key', () => {
  const { sent, heading, go } = setup()
  go({ stop: 'chen', name: 'Chen Neuroscience' })
  heading.update(cart(), 1)
  expect(sent).toEqual([{ type: 'heading', to: 'chen' }])
})

test('only the passenger gets the card, until they dismiss it or the place changes', () => {
  const { heading } = setup()
  expect(heading.card(cart({ to: 'beckman' }), 1)).toBeNull()
  expect(heading.card(cart(), 2)).toBeNull()
  expect(heading.card(undefined, 2)).toBeNull()
  const card = heading.card(cart({ to: 'beckman' }), 2)
  expect(card.title).toBe('Riding to Beckman Auditorium')
  card.buttons.at(-1).press()
  expect(heading.card(cart({ to: 'beckman' }), 2)).toBeNull()
  expect(heading.card(cart({ to: 'chen' }), 2).title).toContain('Chen')
  // Getting out and back in shows it again.
  heading.card(undefined, 2)
  expect(heading.card(cart({ to: 'beckman' }), 2)).not.toBeNull()
})
