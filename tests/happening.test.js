// The room's "Happening now" list and the card for a newly started game.
import { expect, test, vi } from 'vitest'
import { happening, gameCard } from '../src/gameplay/activities/happening'

const name = (id) => ['', 'Quasar', 'Comet'][id]
const actions = () => ({ showMatch: vi.fn(), openGames: vi.fn(), join: vi.fn(), show: vi.fn() })
const world = (extra) => ({ football: null, activities: {}, ...extra })
const tour = (extra) => ({ index: 1, total: 21, name: 'Caltech Hall', member: false, leader: 1, ...extra })
const rows = (c) => happening(c).map((r) => [r.title, r.detail, r.button?.label])
const context = (extra) => ({
  state: { world: world(), game: null }, match: { role: null }, tour: null, name, actions: actions(), ...extra,
})

test('a quiet room lists nothing', () => {
  expect(happening(context())).toEqual([])
})

test('a match, a tour, a shared game and a turn are listed with a way in', () => {
  const state = {
    world: world({
      football: { id: 4, pitch: 1, format: 3, phase: 'lobby' },
      activities: { sprint: { id: 2 }, hoops: null },
    }),
    game: { name: 'relay', stamps: [1, 2], done: false },
  }
  const act = actions()
  const list = context({ state, tour: tour(), actions: act })
  expect(rows(list)).toEqual([
    ['Soccer', '3 a side on South Field', 'Show'],
    ['Walking tour', 'Stop 2 of 21 · Caltech Hall', 'Join'],
    ['Campus relay', '2 of 4 stops found', 'Open'],
    ['100 m sprint', 'Comet is playing', undefined],
  ])
  const found = happening(list)
  found[0].button.press()
  found[1].button.press()
  found[2].button.press()
  expect([act.showMatch, act.join, act.openGames].every((f) => f.mock.calls.length === 1)).toBe(true)
})

test('what you are already in offers the way back, or nothing', () => {
  const state = {
    world: world({ football: { id: 4, pitch: 0, format: 2, phase: 'playing' } }),
    game: { name: 'lights', stage: 1, done: false },
  }
  expect(rows(context({ state, match: { role: 'play' }, tour: tour({ member: true }) }))).toEqual([
    ['Soccer', '2 a side on North Field', undefined],
    ['Walking tour', 'Stop 2 of 21 · Caltech Hall', 'Show route'],
    ['Ditch Day stack', 'House 2 of 3', 'Open'],
  ])
})

test('finished things drop off', () => {
  const state = {
    world: world({ football: { id: 4, pitch: 0, format: 2, phase: 'done' } }),
    game: { name: 'relay', stamps: [1, 2, 3, 4], done: true },
  }
  expect(happening(context({ state }))).toEqual([])
})

test('a new shared game is announced once, to those who did not start it', () => {
  const act = actions()
  const card = gameCard({ name: 'relay', stamps: [], done: false }, { host: 1, self: 2, name, dismissed: null, actions: act })
  expect(card.title).toBe('Quasar started Campus relay')
  expect(card.buttons.map((b) => b.label)).toEqual(['Open', '×'])
  expect(card.key).toBe('game-relay')
  expect(gameCard({ name: 'relay', stamps: [], done: false }, { host: 1, self: 1, name, dismissed: null, actions: act })).toBeNull()
  expect(gameCard({ name: 'relay', stamps: [], done: false }, { host: 1, self: 2, name, dismissed: 'relay', actions: act })).toBeNull()
  expect(gameCard({ name: 'lights', stage: 1, done: false }, { host: 1, self: 2, name, dismissed: null, actions: act })).toBeNull()
})
