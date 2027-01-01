import { afterEach, expect, test, vi } from 'vitest'
import { gamesUI } from '../src/gameplay/games'
import { $, dialog, modal } from '../src/app/ui'
import { field, game } from './matchPlayWiringRig'
import { button, click } from './matchDomRig'
import { inRoom } from './matchInRoomRig'
import { state, withPlayer } from './matchOnlineRig'

vi.mock('../src/activities/huntSession', () => ({ huntSession: () => ({ active: false }) }))
vi.mock('../src/activities/optics', async () => {
  const { modal } = await import('../src/app/ui')
  return { optics: () => modal('Optics') }
})
vi.mock('../src/gameplay/exhibits', () => ({ cart: () => ({}), patrol: () => ({}), craft: () => ({ g: {} }) }))
vi.mock('../src/app/ui', () => {
  const elements = new Map()
  const $ = (name) => {
    if (!elements.has(name)) elements.set(name, { isConnected: true, style: {}, querySelector: $ })
    return elements.get(name)
  }
  const dialog = { close() { this.open = false }, querySelectorAll: () => [] }
  return {
    dialog, $, icon: () => '',
    modal() {
      for (const node of elements.values()) node.isConnected = false
      elements.clear()
      dialog.open = true
    },
  }
})

afterEach(() => vi.unstubAllGlobals())

function setup() {
  dialog.close()
  vi.stubGlobal('location', { hash: '#sprint' })
  vi.stubGlobal('document', { querySelectorAll: () => [], body: { classList: { add() {}, remove() {} } } })
  return gamesUI({
    p: {}, replay: { stop() {} }, guide: { go() {} },
    sky: { get: () => [Date.UTC(2026, 3, 10)], set() {} },
    rooms: {
      leave() {},
      enter: () => ({ cam: { position: { set() {} }, lookAt() {} } }),
    },
  })
}

test.each([[0, 'cannon'], [3, 'rocket'], [4, 'hoops'], [5, 'sprint']])(
  'only starting game %i changes the score to %s',
  (i, title) => {
    const games = setup()
    games.open(i)
    expect(games.musicActivity).toBeNull()
    $('#start').onclick()
    expect(games.musicActivity).toBe(title)
    games.stop()
    expect(games.musicActivity).toBeNull()
  },
)

test.each([[1, 'board'], [2, 'stack'], [6, 'optics']])(
  'dialog %i plays %s while visible and returns to a saved hunt',
  async (i, title) => {
    const games = setup()
    games.hunts.active = true
    expect(games.musicActivity).toBe('clues')
    await games.open(i)
    expect(games.musicActivity).toBe(title)
    modal('Settings')
    expect(games.musicActivity).toBe('clues')
    await games.open(i)
    dialog.close()
    expect(games.musicActivity).toBe('clues')
  },
)

test('shared scoreboard music stays with the local dialog through remote moves', () => {
  const games = setup()
  const room = { id: 7, data: { board: [0, 0] } }
  games.share(room)
  expect(games.musicActivity).toBeNull()
  games.open(1)
  room.data.board[0] = 8
  games.share(room)
  expect(games.musicActivity).toBe('board')
  games.share(null)
  expect(games.musicActivity).toBeNull()
})

test('sprint time follows the countdown and running stride clock', () => {
  const games = setup()
  games.open(5)
  expect(games.sprintTime).toBeNull()
  $('#start').onclick()
  expect(games.sprintTime).toBe(-3)
  games.stride(3)
  expect(games.sprintTime).toBe(0)
  games.shoot()
  games.stride(.5)
  expect(games.sprintTime).toBe(.5)
  games.stop()
  expect(games.sprintTime).toBeNull()
})

test('the room must grant the sprint and sends the clock shown on the stride meter', () => {
  const games = setup()
  const room = { id: 7, now: () => 100, data: {}, send() {}, raceFrame: () => ({ time: 1.25 }) }
  games.share(room)
  games.open(5)
  $('#start').onclick()
  expect(games.musicActivity).toBeNull()
  expect(games.sprintTime).toBeNull()
  room.data.sprint = { id: 7, start: 0 }
  games.share(room)
  games.stride(.1)
  expect(games.musicActivity).toBe('sprint')
  expect(games.sprintTime).toBe(1.25)
  games.share(null)
  expect(games.sprintTime).toBeNull()
})

test('solo soccer keeps music in the pause menu and ends on leave', () => {
  const g = game()
  expect(g.match.musicActivity).toBeNull()
  g.start()
  expect(g.match.musicActivity).toBe('soccer')
  g.press('Escape')
  g.frame()
  expect(g.match.musicActivity).toBe('soccer')
  g.match.leave()
  expect(g.match.musicActivity).toBeNull()
})

test('room soccer ignores the lobby, full time and bystanders', () => {
  const g = inRoom()
  g.room(state({ phase: 'lobby' }))
  expect(g.match.musicActivity).toBeNull()
  g.room(state())
  expect(g.match.musicActivity).toBe('soccer')
  g.room(state({ phase: 'fulltime' }))
  expect(g.match.musicActivity).toBeNull()
  g.room(withPlayer(state(), 1, { human: null }))
  expect(g.match.musicActivity).toBeNull()
})

test('a spectator may watch the action without switching tracks', () => {
  const g = inRoom()
  const others = withPlayer(state(), 1, { human: null })
  g.stand(0, field.halfWidth + 30)
  g.room(others)
  click(button(g.root, 'Watch'))
  g.room(others)
  expect(g.match.active).toBe(true)
  expect(g.match.musicActivity).toBeNull()
})
