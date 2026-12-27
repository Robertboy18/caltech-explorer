// The ViewState: what every screen module is given to draw.
import { describe, expect, test } from 'vitest'
import { buildView } from '../src/matchPlay/viewState.js'
import { assign, createMatch } from '../src/match/state.js'
import { FLAGS, packFrame, unpackFrame } from '../src/match/wire.js'
import { setRestart } from '../src/match/restarts.js'
import { court } from '../src/match/court.js'

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze)
    Object.freeze(value)
  }
  return value
}

const set = (s, slot, patch) =>
  ({ ...s, players: s.players.map((p, i) => (i === slot ? { ...p, ...patch } : p)) })

function live() {
  const s = assign(createMatch({ seed: 4, tick: 100 }), 1, 'you')
  return { ...s, phase: 'live', played: 90, added: 30, score: [2, 1] }
}

describe('buildView', () => {
  test('carries the match as the screens need it, without touching the state', () => {
    const s = deepFreeze(set(live(), 1, { u: 2, v: 3, du: 3, dv: 4, fu: 1, fv: 0 }))
    const view = buildView(s, { me: 1 })
    expect(view).toMatchObject({
      id: 'solo', tick: 100, phase: 'live', score: [2, 1], played: 90, added: 30, period: 1,
      halves: 2, minutes: 3, owner: -1, restart: null, me: 1, paused: null, receiver: -1,
      sides: [1, -1], events: [], goals: [],
    })
    expect(view.court).toEqual(court(0, 3))
    expect(view.ball).toEqual(s.ball)
    expect(view.players).toHaveLength(6)
    expect(view.players[1]).toEqual({
      slot: 1, team: 0, role: 'field', u: 2, v: 3, fu: 1, fv: 0, speed: 5,
      human: 'you', me: true, flags: 0, dive: null,
    })
    expect(view.players[0]).toMatchObject({ role: 'keeper', human: null, me: false })
  })

  test('says what a player is doing in its flags and how far a dive has got', () => {
    const s = set(set(live(), 1, { stun: 200 }), 3, { dive: { start: 90, until: 110, u: 17, v: 1, h: 1 } })
    const view = buildView(s, { me: 1 })
    expect(view.players[1].flags).toBe(FLAGS.stunned)
    expect(view.players[3].flags).toBe(FLAGS.dive)
    expect(view.players[3].dive).toEqual({ u: 17, v: 1, h: 1, t: 0.5, since: 10 })
  })

  test('counts a restart down in whole seconds and says whether it is mine', () => {
    const s = setRestart(set(live(), 1, { u: 0, v: 5 }), { kind: 'throwin', team: 0, u: 0, v: 12 })
    const view = buildView(s, { me: s.restart.taker })
    expect(view.restart).toMatchObject({ kind: 'throwin', team: 0, taker: 1, seconds: 6, mine: true })
    expect(buildView({ ...s, tick: s.restart.deadline + 9 }, { me: 4 }).restart)
      .toMatchObject({ seconds: 0, mine: false })
  })

  test('rings the team mate a pass would go to while I have the ball', () => {
    let s = set(live(), 1, { u: 0, v: 0, fu: 1, fv: 0 })
    s = set(s, 2, { u: 8, v: 1 })
    s = { ...s, owner: 1, ball: { ...s.ball, u: 0.6, v: 0 } }
    expect(buildView(s, { me: 1 }).receiver).toBe(2)
    expect(buildView(s, { me: 4 }).receiver).toBe(-1)
  })

  test('takes a room frame too, given the court', () => {
    const s = set(live(), 1, { stun: 200, du: 2 })
    const view = buildView(unpackFrame(packFrame(s, 1)), { me: 1, court: court(0, 3) })
    expect(view.players[1]).toMatchObject({ flags: FLAGS.stunned, speed: 2, me: true, dive: null })
    expect(view.goals).toEqual([])
  })
})
