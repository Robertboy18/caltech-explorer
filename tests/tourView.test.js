// What the tour card and the room's Tour tab offer each visitor.
import { expect, test, vi } from 'vitest'
import { tourCard, tourTab } from '../src/gameplay/tours/view'
import { all, button, byId, click, fakeRoot } from './matchDomRig'
import { inviteCard } from '../src/matchPlay/inviteCard'

const view = (extra) => ({
  id: 3, index: 1, total: 21, stops: ['Beckman Auditorium', 'Caltech Hall'], name: 'Caltech Hall',
  leader: 1, leading: false, member: true, paused: false, members: [1, 2], here: [1],
  arrived: false, dismissed: false, following: true, ...extra,
})
const name = (id) => ['', 'Quasar', 'Comet'][id]
const labels = (card) => card.buttons.map((b) => b.label)
const actions = () =>
  Object.fromEntries(
    ['create', 'join', 'leave', 'next', 'back', 'pause', 'resume', 'end', 'lead', 'show', 'catchUp', 'dismiss']
      .map((key) => [key, vi.fn()]),
  )

test('someone not along is invited, once', () => {
  const card = tourCard(view({ member: false }), name, actions())
  expect(card.title).toBe('Quasar is leading a tour')
  expect(card.lines).toEqual(['Stop 2 of 21 · Caltech Hall'])
  expect(labels(card)).toEqual(['Join tour', '×'])
  expect(tourCard(view({ member: false, dismissed: true }), name, actions())).toBeNull()
})

test('the guide moves the group; a walker on the way can see the line or jump', () => {
  expect(labels(tourCard(view({ leading: true, leader: 2 }), name, actions()))).toEqual(['Back', 'Next stop', '×'])
  const walking = tourCard(view(), name, actions())
  expect(walking.title).toBe('Tour stop 2 of 21')
  expect(walking.lines).toEqual(['Caltech Hall', '1 of 2 here'])
  expect(labels(walking)).toEqual(['Show route', 'Catch up', '×'])
  expect(labels(tourCard(view({ arrived: true }), name, actions()))).toEqual(['×'])
  expect(tourCard(view({ paused: true }), name, actions()).lines[1]).toBe('Paused by the guide')
  expect(tourCard(null, name, actions())).toBeNull()
})

test('a card is rebuilt when what it offers changes', () => {
  const keys = [view(), view({ arrived: true }), view({ leading: true }), view({ paused: true }), view({ index: 2 })]
    .map((v) => tourCard(v, name, actions()).key)
  expect(new Set(keys).size).toBe(keys.length)
})

function tab(state, more = {}) {
  const root = fakeRoot()
  const act = actions()
  const draft = { query: '', chosen: [] }
  const paint = () => {
    root.replaceChildren()
    tourTab(root, state, { isHost: true, name, self: 2, draft, actions: act, repaint: paint, ...more })
  }
  paint()
  return { root, act, draft }
}
const texts = (root) => all(root).map((n) => n.own).filter(Boolean)
const input = (root) => all(root).find((n) => n.tagName === 'INPUT')

test('a host starts the Caltech walk or chosen stops', () => {
  const { root, act, draft } = tab(null)
  click(all(root).find((n) => n.tagName === 'BUTTON' && n.textContent.startsWith('Caltech walking tour')))
  expect(act.create).toHaveBeenCalledWith('caltech')
  const field = input(root)
  field.value = 'caltech hall'
  field.oninput()
  click(button(root, 'Add Caltech Hall'))
  expect(draft.chosen).toEqual(['hall'])
  expect(button(root, 'Add Caltech Hall')).toBeUndefined()
  click(button(root, 'Start tour · 1 stop'))
  expect(act.create).toHaveBeenLastCalledWith(['hall'])
})

test('a guest without a tour is told who can start one', () => {
  const { root } = tab(null, { isHost: false })
  expect(texts(root)).toContain('The host can lead a walking tour.')
  expect(input(root)).toBeUndefined()
})

test('members see the stops and their controls, the guide can hand over', () => {
  const { root, act } = tab(view({ leading: true, leader: 2, here: [2] }), { isHost: false })
  expect(texts(root)).toContain('Stop 2 of 21 · Caltech Hall')
  for (const label of ['Back', 'Next stop', 'Pause', 'End tour']) expect(button(root, label), label).toBeTruthy()
  click(button(root, 'Make guide'))
  expect(act.lead).toHaveBeenCalledWith(1)
  const walker = tab(view(), { isHost: false })
  for (const label of ['Show route', 'Catch up', 'Leave tour']) expect(button(walker.root, label), label).toBeTruthy()
  expect(button(walker.root, 'End tour')).toBeUndefined()
  click(button(tab(view({ member: false }), { isHost: false }).root, 'Join tour'))
})

test('the guide is offered only what the room will do', () => {
  const lead = (extra) => labels(tourCard(view({ leading: true, ...extra }), name, actions()))
  expect(lead({ index: 0 })).toEqual(['Next stop', '×'])
  expect(lead({ index: 20 })).toEqual(['Back', 'End tour', '×'])
  expect(lead({ paused: true })).toEqual(['Resume', '×'])
  const panel = tab(view({ leading: true, leader: 2, index: 0, paused: true }), { isHost: false }).root
  expect(button(panel, 'Back')).toBeUndefined()
  expect(button(panel, 'Next stop')).toBeUndefined()
  expect(button(panel, 'Resume')).toBeTruthy()
})

test('a host who has not joined can still end the tour', () => {
  const { root, act } = tab(view({ member: false }), { isHost: true })
  click(button(root, 'End tour'))
  expect(act.end).toHaveBeenCalled()
  expect(button(tab(view({ member: false }), { isHost: false }).root, 'End tour')).toBeUndefined()
})

test('the invitation is redrawn for a new guide, and buttons keep their own focus', () => {
  const key = (leader) => tourCard(view({ member: false, leader }), name, actions()).key
  expect(key(1)).not.toBe(key(2))
  const { root } = tab(view({ leading: true, leader: 2, members: [2, 1] }), { isHost: false })
  expect(button(root, 'Make guide').getAttribute('data-key')).toBe('lead-1')
  const picker = tab(null)
  const field = input(picker.root)
  field.value = 'caltech hall'
  field.oninput()
  click(button(picker.root, 'Add Caltech Hall'))
  expect(button(picker.root, 'Remove').getAttribute('data-key')).toBe('drop-hall')
})

test('leaving the room takes the card and its note away', () => {
  const root = fakeRoot()
  const card = inviteCard(root, { id: 'tourInvite', note: 'tourNote' })
  card.show(tourCard(view(), name, actions()))
  card.say('No safe landing nearby.')
  card.clear()
  expect(byId(root, 'tourInvite')).toBeUndefined()
  expect(byId(root, 'tourNote')).toBeUndefined()
})
