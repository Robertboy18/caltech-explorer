// What the Games tab offers about races.
import { expect, test, vi } from 'vitest'
import { raceSection } from '../src/gameplay/activities/raceView'
import { all, fakeRoot } from './matchDomRig'

function shown(view, isHost = false) {
  const root = fakeRoot()
  raceSection(root, view, { isHost, actions: { create: vi.fn(), join: vi.fn(), cancel: vi.fn() } })
  return all(root).filter((n) => n.tagName === 'BUTTON').map((n) => n.textContent)
}
const view = (extra) => ({ name: 'Track dash', phase: 'open', entrants: [1], in: true, hosting: true, ...extra })

test('with no race on, each course can be opened', () => {
  expect(shown(null)).toEqual([
    'Track dashOn foot',
    'Track lap by bikeBy bike',
    'Industrial Area cart runFrom the wheel of a cart',
    'Quantum Hoops shoot-outFive shots each at Braun Gym',
  ])
})

test('the opener can cancel until the start, the room host at any time', () => {
  expect(shown(view())).toEqual(['Cancel race'])
  expect(shown(view({ phase: 'running' }))).toEqual([])
  expect(shown(view({ phase: 'running', hosting: false }), true)).toEqual(['Cancel race'])
})

test('others can join an open race', () => {
  expect(shown(view({ in: false, hosting: false }))).toEqual(['Join race'])
})

test('a room host who is not in the race can still call its start', () => {
  expect(shown(view({ in: false, hosting: false, canStart: true }), true))
    .toEqual(['Join race', 'Start race', 'Cancel race'])
})
