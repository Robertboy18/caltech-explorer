// A room's match on the screen: the setup card's choices, the HUD's room
// wording, the camera while taking a place, and matchPlay's wiring.
import { describe, expect, test } from 'vitest'
import { PerspectiveCamera } from 'three'
import { matchSetup } from '../src/matchPlay/setup.js'
import { matchHud } from '../src/matchPlay/hud.js'
import { matchCamera } from '../src/matchPlay/camera.js'
import { buildView } from '../src/matchPlay/viewState.js'
import { court } from '../src/match/court.js'
import { packFrame } from '../src/match/wire.js'
import { assign, summary } from '../src/match/state.js'
import { scorerText } from '../src/matchPlay/hudText.js'
import { button, byId, click, event, fakeRoot, showing } from './matchDomRig.js'
import { game } from './matchPlayWiringRig.js'
import { inRoom } from './matchInRoomRig.js'
import { state } from './matchOnlineRig.js'

const field = court(0, 3)

describe('the setup card in a room', () => {
  const open = (on) => {
    const root = fakeRoot()
    const cards = matchSetup(root)
    const calls = []
    cards.open({}, {
      start: (choice) => calls.push(['solo', choice.format]),
      close: () => {},
      ...Object.fromEntries(Object.entries(on).map(([name, value]) =>
        [name, value === true && name !== 'inRoom' ? (choice) => calls.push([name, choice?.format]) : value])),
    })
    return { root, cards, calls }
  }
  const solo = 'Play solo (others won\u2019t see it)'

  test('invites the room first, with solo second', () => {
    const { root, cards, calls } = open({ inRoom: true, invite: true })
    click(button(root, 'Invite the room'))
    click(button(root, solo))
    expect(cards.key(event({ code: 'Enter' }))).toBe(true)
    expect(calls).toEqual([['invite', 3], ['solo', 3], ['invite', 3]])
  })

  test('offers to join what the room is already playing', () => {
    const { root, calls } = open({ inRoom: true, join: true })
    expect(button(root, 'Invite the room')).toBeUndefined()
    click(button(root, 'Join the room\u2019s match'))
    expect(calls.map(([name]) => name)).toEqual(['join'])
  })

  test('is as before alone, and solo only in a room without matches', () => {
    expect(button(open({ inRoom: false }).root, 'Kick off')).toBeTruthy()
    const old = open({ inRoom: true })
    expect(button(old.root, solo)).toBeTruthy()
    expect(button(old.root, 'Invite the room')).toBeUndefined()
  })
})

describe('the HUD in a room', () => {
  const view = (more = {}) => ({ ...buildView(state({ tick: 100 }), { me: 1 }), ...more })
  const hud = () => {
    const root = fakeRoot()
    const calls = []
    const actions = Object.fromEntries(
      ['menu', 'resume', 'restart', 'quit', 'camera', 'mute'].map((n) => [n, () => calls.push(n)]))
    return { root, calls, hud: matchHud(root, actions) }
  }
  const draw = (h, v, room) => h.hud.update(v, { charge: null, muted: false, follow: false, room })

  test('its menu resumes or leaves, and has no restart', () => {
    const h = hud()
    draw(h, view({ paused: 'menu' }), { watching: false, organiser: true })
    const menu = byId(h.root, 'matchMenu')
    expect(showing(menu)).toBe(true)
    expect(menu.textContent).toContain('Match menu')
    expect(showing(button(menu, 'Restart'))).toBe(false)
    click(button(menu, 'Resume'))
    click(button(menu, 'Leave match'))
    expect(h.calls).toEqual(['resume', 'quit'])
  })

  test('a watcher keeps watching or stops, with no camera button', () => {
    const h = hud()
    draw(h, view({ paused: 'menu', me: -1 }), { watching: true, organiser: false })
    const menu = byId(h.root, 'matchMenu')
    expect(button(menu, 'Keep watching')).toBeTruthy()
    expect(button(menu, 'Stop watching')).toBeTruthy()
    expect(showing(button(h.root, 'Camera'))).toBe(false)
  })

  test('only the organiser is offered a rematch at full time', () => {
    for (const organiser of [true, false]) {
      const h = hud()
      draw(h, view({ phase: 'fulltime', paused: null }), { watching: false, organiser })
      const over = byId(h.root, 'matchOver')
      const again = button(over, 'Rematch')
      expect(showing(again)).toBe(organiser)
      expect(button(over, 'Leave match')).toBeTruthy()
    }
  })

  test('solo wording is unchanged', () => {
    const h = hud()
    draw(h, view({ paused: 'menu' }), null)
    const menu = byId(h.root, 'matchMenu')
    expect(menu.textContent).toContain('Paused')
    expect(showing(button(menu, 'Restart'))).toBe(true)
    expect(button(menu, 'Quit match')).toBeTruthy()
  })
})

test('only a person on my side is called a team mate', () => {
  const view = buildView(state(), { me: 1 })
  // Slot 4 is the other person, on the other side.
  expect(scorerText(view, { team: 1, slot: 4 })).toBe('Navy player')
  expect(scorerText(view, { team: 0, slot: 4 })).toBe('Own goal by Navy player')
  const beside = buildView(assign(state(), 2, '12'), { me: 1 })
  expect(scorerText(beside, { team: 0, slot: 2 })).toBe('Orange team mate')
})

test('the match camera waits while a place is being taken', () => {
  const camera = matchCamera(() => 0)
  const view = buildView(state(), { me: -1 })
  expect(camera.yaw(view)).not.toBeNull()
  expect(camera.yaw({ ...view, pending: true })).toBeNull()
  expect(new PerspectiveCamera().position.x).toBe(0)
})

describe('matchPlay in a room', () => {
  test('a seat puts the match up, takes me to my place, and full time or the end takes it down', () => {
    const g = inRoom()
    g.stand(0, field.halfWidth + 80)
    g.world.mode = 1
    // Invited from far off and in flight: the place is mine wherever I am.
    g.match.setup()
    g.bag.opened.on.invite({ pitch: 0, format: 3, level: 0, minutes: 3, walls: false })
    g.room(state())
    expect(g.match.active).toBe(true)
    expect(g.match.running()).toBe(true)
    expect(g.world.visits).toHaveLength(1)
    expect(g.jumps()).toBe(1)
    expect(g.sent.map((m) => m.action)).toEqual(['create', 'watch'])
    expect(g.said('controls.show')).toHaveLength(1)
    expect(g.last('view.draw')[1]).toMatchObject({ me: 1 })
    expect(g.last('hud.update')[2].room).toEqual({ watching: false, organiser: true })
    expect(g.world.suspended.at(-1)).toBe(0)
    g.room(null)
    expect(g.match.active).toBe(false)
    expect(g.match.running()).toBe(false)
    expect(g.said('hud.hide')).toHaveLength(1)
    expect(g.world.suspended.at(-1)).toBeNull()
  })

  test('Escape opens the menu without stopping the match, and leaving tells the room', () => {
    const g = inRoom()
    g.room(state())
    expect(g.press('Escape')[0]).toBe(true)
    expect(g.match.offer()[0]).toBe('Resume match')
    g.match.offer()[1]()
    g.bag.actions.quit()
    expect(g.sent.at(-1)).toEqual({ type: 'match', action: 'leave' })
    g.room(state())
    expect(g.match.active).toBe(false)
  })

  test('a press goes to the room, and at full time the organiser may ask again', () => {
    const g = inRoom()
    g.room(state())
    expect(g.bag.hands.act({ kind: 'tackle', yaw: 0 })).toBe(true)
    expect(g.sent.at(-1)).toMatchObject({ type: 'match', action: 'act', kind: 'tackle' })
    g.room(state({ phase: 'fulltime' }))
    g.bag.actions.restart()
    expect(g.sent.at(-1)).toEqual({ type: 'match', action: 'rematch' })
    expect(g.match.offer()[0]).toBe('Rematch')
  })

  test('someone counted in by standing near hears it from their first press', () => {
    const g = inRoom()
    g.room(state())
    expect(g.said('sound.unlock')).toEqual([])
    g.press('KeyW')
    expect(g.said('sound.unlock')).toHaveLength(1)
    expect(g.bag.hands.act({ kind: 'pass', yaw: 0 })).toBe(true)
    expect(g.said('sound.unlock')).toHaveLength(2)
  })

  test('a passer-by sees the match but is not in it, and a lost room clears it', () => {
    const g = inRoom()
    g.stand(0, field.halfWidth + 30)
    const s = state()
    const other = { ...s, players: s.players.map((p) => (p.human === '7' ? { ...p, human: null } : p)) }
    g.room(other)
    expect(g.match.active).toBe(false)
    expect(g.said('view.draw').length).toBeGreaterThan(0)
    expect(g.match.people().length).toBeGreaterThan(0)
    expect(g.said('hud.update')).toEqual([])
    expect(g.world.visits).toEqual([])
    g.match.clear()
    expect(g.said('view.hide')).toHaveLength(1)
    expect(g.match.people()).toEqual([])
  })

  test('a solo match in a room carries on beside the room\u2019s', () => {
    const g = inRoom()
    g.start()
    expect(g.match.active).toBe(true)
    expect(g.match.running()).toBe(false)
    const s = state()
    g.room({ ...s, players: s.players.map((p) => (p.human === '7' ? { ...p, human: null } : p)) })
    expect(g.last('view.draw')[1].id).toMatch(/^solo-/)
    expect(g.match.notice('There is no match to join.')).toBe(true)
    expect(g.match.notice('Unrelated.')).toBe(false)
  })
})
