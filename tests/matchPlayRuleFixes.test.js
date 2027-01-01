// The screen's side of a review of the laws: tackling as main.js walks, what is
// said of fouls, cards, offside and free kicks, and where a person is put.
import { describe, expect, test } from 'vitest'
import { PerspectiveCamera, Scene } from 'three'
import { matchBody } from '../src/matchPlay/body.js'
import { matchMovement } from '../src/matchPlay/movement.js'
import { matchHud } from '../src/matchPlay/hud.js'
import { restartKeys, restartText, restartTouch, rulingText } from '../src/matchPlay/hudText.js'
import { matchView } from '../src/matchPlay/view.js'
import { walkUp } from '../src/together/movement.js'
import { court } from '../src/match/court.js'
import { TIMES } from '../src/match/config.js'
import { referee } from '../src/match/referee.js'
import { setRestart } from '../src/match/restarts.js'
import { addTouch } from '../src/match/edit.js'
import { toWorld } from '../src/gameplay/soccer.js'
import { byId, fakeRoot, showing } from './matchDomRig.js'
import { event, match, see, set as place } from './matchSceneRig.js'
import { rig as solo } from './matchPlayRig.js'
import { rig as room, state as roomState, withPlayer } from './matchOnlineRig.js'
import { ball, live, person, set } from './matchLawsRig.js'

/** A solo frame at a time, the player walked the way main.js walks them. */
function tackleFrom(gap) {
  let s = person(live({ level: 1 }), 1, 'you')
  s = set(set(s, 1, { u: 0, v: 0, fu: 1, fv: 0 }), 4, { u: gap, v: 0, fu: 1, fv: 0, stun: 1e9 })
  const g = solo({ state: ball(s, 8, 8) })
  g.stand(0, 0)
  g.host.start()
  let shown = g.frame(0)
  const body = matchBody(g.player)
  const movement = matchMovement({
    p: g.player, keys: {}, modeIs: (m) => m === 0, camera: { yaw: () => null }, body, charge: () => null,
    now: () => ({ shown, seen: shown, host: g.host, watching: false, gone: () => false }),
  })
  g.host.act({ kind: 'tackle', yaw: g.player.yaw })
  const dt = 1 / 60
  for (let i = 0; i < 40; i++) {
    shown = g.frame()
    body.update(shown, i * 16, dt)
    if (!shown.players[shown.me].lunge) continue
    const step = dt * movement.speed(true)
    const [f, s2] = movement.steer(0, 0)
    const a = Math.sin(g.player.yaw), b = Math.cos(g.player.yaw)
    const to = { x: g.player.x + (a * f + b * s2) * step, z: g.player.z + (-b * f + a * s2) * step }
    Object.assign(g.player, walkUp(g.player, to, movement.people(), dt, movement.elbow()))
  }
  return { state: g.host.state(), movement }
}

describe('a tackle as the screen walks it', () => {
  test.each([1, 1.6])('from %s m behind reaches the man and is a foul', (gap) => {
    const { state } = tackleFrom(gap)
    expect(state.events.map((e) => e.kind)).toContain('foul')
  })

  test('gives no room away once it is over', () => {
    expect(tackleFrom(1).movement.elbow()).toBeUndefined()
  })
})

describe('what a tackle came to', () => {
  const view = (more) => ({
    id: 'a', court: court(0, 3), me: 0, tick: 10, players: [{ team: 0, flags: 0 }], events: [], restart: null,
    ...more,
  })
  const lunging = view({
    players: [{ team: 0, flags: 0, lunge: { kind: 'tackle', fu: 1, fv: 0 } }], events: [event(1, 'tackle', { slot: 0 })],
  })
  const after = (body, ...events) =>
    body.update(view({ tick: 40, events: [event(1, 'tackle', { slot: 0 }), ...events] }), 0, 0.1)
  const begun = () => {
    const body = matchBody({ yaw: 0 })
    body.update(lunging, 0, 0.1)
    return body
  }

  test('is left to the banner when it was a foul', () => {
    expect(after(begun(), event(2, 'foul', { slot: 0 }))).toBe('')
  })

  test('takes the miss back when the room calls the foul later', () => {
    const body = begun()
    expect(after(body)).toBe('Missed tackle')
    expect(after(body, event(2, 'foul', { slot: 0 }))).toBe('')
  })

  test('is not a miss when I was the one fouled', () => {
    expect(after(begun(), event(2, 'foul', { slot: 3 }))).toBe('')
  })
})

const shown = (more = {}) => ({
  id: 'a', tick: 100, phase: 'live', until: 0, score: [1, 1], period: 1, halves: 2, minutes: 3,
  played: 1800, added: 0, goals: [], me: 1, restart: null, events: [], paused: null,
  players: [
    { team: 0, role: 'keeper', human: null }, { team: 0, role: 'field', human: 'you' },
    { team: 0, role: 'field', human: null }, { team: 1, role: 'keeper', human: null },
    { team: 1, role: 'field', human: null }, { team: 1, role: 'field', human: null },
  ],
  ...more,
})

describe('a card shown as play stops for something bigger', () => {
  function hud() {
    const root = fakeRoot()
    const made = matchHud(root, {})
    const update = (more) => made.update(shown(more), { charge: null, muted: false, follow: false, cue: '' })
    update({})
    return { update, text: () => (showing(byId(root, 'matchBanner')) ? byId(root, 'matchBanner').textContent : '') }
  }
  const card = event(2, 'card', { slot: 1, team: 0, power: 2 })

  test.each(['goal', 'halftime'])('is announced after the %s', (phase) => {
    const h = hud()
    const events = [event(1, 'goal', { slot: 4, team: 1 }), card]
    h.update({ tick: 101, phase, events })
    expect(h.text()).not.toContain('Red card')
    const next = [...events, event(3, 'kickoff', { team: 0 })]
    h.update({ tick: 400, phase: 'restart', events: next })
    expect(h.text()).toContain('Red card')
    h.update({ tick: 460, phase: 'restart', events: next })
    expect(h.text()).toContain('Red card')
    h.update({ tick: 600, phase: 'restart', events: next })
    expect(h.text()).toBe('')
  })

  test('is not carried into another match', () => {
    const h = hud()
    h.update({ tick: 101, phase: 'goal', events: [card] })
    h.update({ id: 'b', tick: 0 })
    h.update({ id: 'b', tick: 1 })
    expect(h.text()).toBe('')
  })
})

describe('what the rulings say', () => {
  const restart = (kind, indirect, mine = true) => ({ kind, indirect, mine, team: 0, seconds: 5 })
  const taking = (kind, indirect) => shown({ phase: 'restart', restart: restart(kind, indirect) })

  test('offside says who was past the line', () => {
    const ruled = (slot) => rulingText(shown(), [
      event(1, 'offside', { slot, team: slot < 3 ? 0 : 1 }), event(2, 'freekick', { team: 1 }),
    ])
    expect(ruled(1).sub).toBe('You were past the line when it was played')
    expect(ruled(4).sub).toBe('Navy player was past the line when it was played')
  })

  test('a red card with a penalty says both', () => {
    const events = [event(1, 'card', { slot: 1, team: 0, power: 2 }), event(2, 'penalty', { team: 1 })]
    expect(rulingText(shown(), events).sub).toBe('You · off for 60 s · penalty to Navy')
  })

  test('an indirect free kick is marked, with no shot offered', () => {
    const view = taking('freekick', true)
    expect(restartText(view)).toBe('Your indirect free kick (5s)')
    expect(restartKeys(view)).toBe('Left/right aim, F pass to a team mate')
    expect(rulingText(view, [event(1, 'freekick', { team: 0 })]).title).toBe('Indirect free kick')
  })

  test('a second touch is named as the reason', () => {
    let s = setRestart(live(), { kind: 'kickoff', team: 0, u: 0, v: 0 })
    s = { ...s, phase: 'live', restart: null, taken: { kind: 'kickoff', team: 0, slot: 1, indirect: false } }
    s = addTouch(addTouch(s, 1, 'pass'), 1, 'trap')
    const after = referee({ ...s, owner: -1 }, s.ball)
    expect(rulingText(shown({ restart: restart('freekick', true) }), after.events.slice(-2)))
      .toMatchObject({ title: 'Second touch', sub: 'Indirect free kick to Navy' })
  })

  test('a phone is told how to aim a penalty or free kick', () => {
    expect(restartTouch(taking('penalty'))).toBe('Stick left or right to aim, then Shoot')
    expect(restartTouch(taking('freekick'))).toBe('Stick left or right to aim, then Shoot or Pass')
    expect(restartTouch(taking('freekick', true))).toBe('Stick left or right to aim, then Pass')
    expect(restartTouch(taking('corner'))).toBe('')
    expect(restartTouch(shown())).toBe('')
  })

  test('the restart line carries it', () => {
    const root = fakeRoot()
    matchHud(root, {}).update(taking('penalty'), { charge: null, muted: false, follow: false })
    const hint = byId(root, 'matchRestart').children.find((n) => n.className === 'match-touch')
    expect(hint.textContent).toContain('Stick left or right')
  })
})

describe('the marker over a hidden ball', () => {
  /** The size it is drawn at, from behind a taker who hides the ball. */
  function marker(kind) {
    const scene = new Scene()
    let s = place(match(), 1, { u: 10.4, v: 0 })
    s = setRestart(s, { kind, team: 0, u: 11, v: 0, ...(kind === 'penalty' && { fouled: 1 }) })
    s = place(s, 1, { u: 10.4, v: 0 })
    matchView(scene, () => 0).draw(see(s))
    const camera = new PerspectiveCamera()
    const [x, z] = toWorld(0, 4, 0)
    camera.position.set(x, 1.2, z)
    camera.updateMatrixWorld()
    const mesh = scene.getObjectByName('match beacon')
    mesh.onBeforeRender(null, scene, camera)
    return mesh.matrixWorld.getMaxScaleOnAxis()
  }

  test('shows as usual, but not over the keeper while I aim a penalty', () => {
    expect(marker('freekick')).toBeGreaterThan(0)
    expect(marker('penalty')).toBe(0)
  })
})

describe('sent off in a room', () => {
  const sentOff = (more) => withPlayer(roomState(more), 1, { bin: TIMES.sinBin, offUntil: 1e9 })

  const kickoff = () =>
    withPlayer(setRestart(sentOff(), { kind: 'kickoff', team: 1, u: 0, v: 0 }), 1, { u: 2, v: -13.2 })

  test('I am not stood on my kick off place', () => {
    const r = room()
    r.stand(0, -14)
    r.send(sentOff())
    r.run(100)
    r.world.placed.length = 0
    r.send(kickoff())
    r.run(100)
    expect(r.world.placed).toEqual([])
  })

  test('nor on arriving as one is taken', () => {
    const r = room()
    r.stand(0, -14)
    r.send(kickoff())
    r.run(100)
    expect(r.at()[0]).toBeCloseTo(2)
    expect(r.at()[1]).toBeCloseTo(-13.2)
  })
})
