// online.js: a shared match as one screen hosts it.
import { describe, expect, test } from 'vitest'
import { field, rig, state, still, withPlayer } from './matchOnlineRig.js'
import { takerSpot } from '../src/match/restarts.js'
import { spotOf } from '../src/match/state.js'
import { toWorld } from '../src/gameplay/soccer.js'
import { FLAGS } from '../src/match/wire.js'
import { assign, createMatch } from '../src/match/state.js'
import { resize } from '../rooms/matchSeats.js'

const apart = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)
// Settle me in a slot, then stand somewhere.
function seated(more = {}, at = [-6, 3]) {
  const r = rig()
  const s = state(more)
  r.send(s)
  r.run(50)
  r.stand(...at)
  r.run(50)
  r.world.placed.length = 0
  return { ...r, s }
}

describe('the view', () => {
  test('is nothing until a frame arrives', () => {
    const { host, world } = rig()
    expect(host.kind).toBe('room')
    expect(host.view(world.now)).toBeNull()
  })

  test('names my slot, the record settings and the court', () => {
    const { send, run } = rig()
    send(state({ score: [2, 1] }))
    const view = run(100)
    expect(view).toMatchObject({ id: 'm1', phase: 'live', me: 1, score: [2, 1], minutes: 3, level: 0 })
    expect(view.court).toEqual(field)
    expect(view.players).toHaveLength(6)
    expect(view.players[1]).toMatchObject({ me: true, human: '7' })
    expect(view.players[4].human).toBe('9')
  })

  test('rings the team mate a pass would find while I have the ball', () => {
    const s = withPlayer(state({ owner: 1, ball: { ...still, u: -5.4, v: 3 } }), 2, { u: 4, v: 3 })
    const r = rig()
    r.send(s)
    r.run(50)
    r.stand(-6, 3)
    expect(r.run(100).receiver).toBe(2)
  })

  test('a watcher has no slot', () => {
    const { send, run, world } = rig({ me: 33 })
    send(state())
    expect(run(100).me).toBe(-1)
    expect(world.placed).toEqual([])
  })

  test('draws my own body where I am now and others where their avatar is', () => {
    const r = seated()
    const [x, z] = toWorld(0, 9, -2)
    r.world.drawn.set(9, { x, z })
    r.stand(-4, 2)
    const view = r.run(20)
    expect(view.players[1].u).toBeCloseTo(-4, 1)
    expect(view.players[4].u).toBeCloseTo(9, 1)
    expect(view.players[4].v).toBeCloseTo(-2, 1)
  })

  test('draws CPU players between frames, a little behind', () => {
    const r = rig()
    const s = withPlayer(state(), 2, { u: -10, v: 0, du: 6, dv: 0 })
    for (let i = 0; i < 6; i++) {
      r.send(withPlayer(s, 2, { u: -10 + i * 0.6 }))
      r.run(100)
    }
    // 150 ms behind the newest: about 1.5 frames of travel, and never a jump.
    let last = r.run(1).players[2].u
    expect(last).toBeGreaterThan(-8.6)
    expect(last).toBeLessThan(-6.8)
    r.send(withPlayer(s, 2, { u: -10 + 6 * 0.6 }))
    for (let i = 0; i < 6; i++) {
      const u = r.run(1000 / 60).players[2].u
      expect(u - last).toBeGreaterThanOrEqual(-1e-6)
      expect(u - last).toBeLessThan(0.3)
      last = u
    }
  })

  test('runs a late CPU on for no more than 200 ms', () => {
    const r = rig()
    r.send(withPlayer(state(), 2, { u: -10, v: 0, du: 5, dv: 0 }))
    expect(r.run(1500).players[2].u).toBeLessThanOrEqual(-8.99)
  })

  test('orders frames by n alone and starts again with a new match', () => {
    const r = rig()
    const first = r.send(state({ score: [1, 0] }))
    r.host.frame({ ...first, n: first.n - 1, score: [0, 0] })
    expect(r.run(50).score).toEqual([1, 0])
    r.send(state({ id: 'm2', score: [0, 3] }))
    expect(r.run(50)).toMatchObject({ id: 'm2', score: [0, 3] })
  })

  test('says when the room has gone quiet in play, not in a lobby', () => {
    const r = rig()
    r.send(state())
    expect(r.run(500).waiting).toBe(false)
    expect(r.run(2000).waiting).toBe(true)
    r.send(state({ phase: 'lobby' }))
    expect(r.run(3000).waiting).toBe(false)
  })
})

describe('events', () => {
  const event = (n, kind, slot = 2, team = 0) => ({ n, kind, slot, team, u: 0, v: 0, power: 0 })

  test('the first frame is only a baseline; new ones are told once', () => {
    const r = rig()
    r.send(state({ events: [event(5, 'goal')] }))
    expect(r.run(100).events).toEqual([])
    const s = state({ events: [event(5, 'goal'), event(6, 'kickoff')] })
    r.send(s)
    r.send(s)
    const view = r.run(400)
    expect(view.events.map((e) => e.kind)).toEqual(['kickoff'])
  })
})

describe('taking my place', () => {
  test('a new slot takes me to my formation spot in the lobby, once', () => {
    const r = rig()
    r.stand(-30, 30)
    const s = state({ phase: 'lobby' })
    r.send(s)
    r.run(100)
    r.send(s)
    r.run(100)
    expect(r.world.placed).toHaveLength(1)
    const spot = spotOf(s, 1)
    expect(r.at()[0]).toBeCloseTo(spot.u, 1)
    expect(r.at()[1]).toBeCloseTo(spot.v, 1)
  })

  test('a place still held by the CPU takes me beside it and gives me no control', () => {
    const r = rig()
    r.stand(-60, 60)
    const s = withPlayer(state(), 1, { u: 3, v: 4 })
    r.send(s, { more: { pending: [1] } })
    const view = r.run(100)
    expect(r.world.placed).toHaveLength(1)
    expect(apart({ u: r.at()[0], v: r.at()[1] }, { u: 3, v: 4 })).toBeLessThan(3)
    expect(view).toMatchObject({ me: -1, pending: true })
    // The CPU is still drawn until I arrive.
    expect(view.players[1].human).toBeNull()
    expect(r.host.act({ kind: 'shot', yaw: 0, power: 1 })).toBe(false)
    r.send(s)
    expect(r.run(50)).toMatchObject({ me: 1, pending: false })
    expect(r.world.placed).toHaveLength(1)
  })

  test('takes me to the kickoff, and to the ball when the restart is mine', () => {
    const r = seated({}, [8, 8])
    const kickoff = {
      kind: 'kickoff', team: 1, u: 0, v: 0, taker: 4, readyAt: 1, deadline: 99999, latest: 99999,
      indirect: false, person: true,
    }
    const s = state({ phase: 'restart', restart: kickoff })
    r.send(s)
    r.run(100)
    expect(r.at()[0]).toBeCloseTo(spotOf(s, 1).u, 1)
    const corner = { ...kickoff, kind: 'corner', team: 0, u: 18, v: 12, taker: 1, latest: 88888 }
    const own = state({ phase: 'restart', restart: corner })
    r.send(own)
    r.run(100)
    const spot = takerSpot(own)
    expect(r.at()[0]).toBeCloseTo(spot.u, 1)
    expect(r.at()[1]).toBeCloseTo(spot.v, 1)
    expect(r.world.placed).toHaveLength(2)
  })

  test('someone who cannot play is not fetched back for a restart', () => {
    const r = seated()
    r.world.away = true
    r.send(state({
      phase: 'restart',
      restart: { kind: 'kickoff', team: 0, u: 0, v: 0, taker: 1, readyAt: 1, latest: 5, deadline: 5 },
    }))
    r.run(100)
    expect(r.world.placed).toEqual([])
  })

  test('holds me out of the gap, and on the spot when I take it', () => {
    const r = seated()
    const theirs = {
      kind: 'corner', team: 1, u: -18, v: 12, taker: 4, readyAt: 1, deadline: 99999, latest: 7,
      indirect: false, person: true,
    }
    r.send(state({ phase: 'restart', restart: theirs }))
    r.run(50)
    const [u, v] = r.host.constrain(-17, 11)
    expect(Math.hypot(u + 18, v - 12)).toBeGreaterThanOrEqual(field.gap - 0.01)
    const mine = { ...theirs, kind: 'freekick', team: 0, u: 2, v: 2, taker: 1, latest: 8 }
    const s = state({ phase: 'restart', restart: mine })
    r.send(s)
    // Nothing moves me before I have been put there properly.
    expect(r.host.constrain(5, 5)).toEqual([5, 5])
    r.run(50)
    expect(r.host.constrain(5, 5)).toEqual([takerSpot(s).u, takerSpot(s).v])
  })
})

describe('the ball', () => {
  const loose = (more) => ({ ...still, ...more })

  test('flies on from the last frame to now, at most 300 ms', () => {
    const r = seated()
    r.send(state({ ball: loose({ u: -5, v: -8, du: 10 }) }), { late: 100 })
    const view = r.host.view(r.world.now)
    expect(view.ball.u).toBeGreaterThan(-4.2)
    expect(view.ball.u).toBeLessThan(-3.9)
    expect(r.run(2000).ball.u).toBeLessThan(-2)
  })

  test('at my feet it follows me at once', () => {
    const r = seated({ owner: 1, ball: loose({ u: -5.4, v: 3 }) })
    for (let i = 1; i <= 30; i++) {
      r.stand(-6 + i * 0.12, 3)
      r.run(1000 / 60)
    }
    const view = r.run(1)
    expect(view.owner).toBe(1)
    expect(view.ball.u - view.players[1].u).toBeGreaterThan(0.3)
    expect(view.ball.u - view.players[1].u).toBeLessThan(1)
  })

  test('at another person it is drawn with their figure', () => {
    const r = seated()
    const [x, z] = toWorld(0, 9, -2)
    r.world.drawn.set(9, { x, z })
    r.send(state({ owner: 4, ball: loose({ u: 6, v: -2 }) }))
    const view = r.run(600)
    expect(view.owner).toBe(4)
    expect(Math.hypot(view.ball.u - 9, view.ball.v + 2)).toBeLessThan(1)
  })

  test('is mine as soon as I reach it, until the room disagrees', () => {
    const r = seated({ ball: loose({ u: 0, v: 0 }) }, [-3, 0])
    expect(r.run(100).owner).toBe(-1)
    r.stand(-0.5, 0)
    expect(r.run(50).owner).toBe(1)
    // Never confirmed: it goes back.
    for (let i = 0; i < 12; i++) {
      r.send(state({ ball: loose({ u: 0, v: 0 }) }))
      r.run(100)
    }
    expect(r.run(20).owner).toBe(-1)
  })

  test('a correction is eased in and a big or restarted one is snapped', () => {
    const r = seated()
    r.send(state({ ball: loose({ u: 0, v: 0 }) }))
    r.run(300)
    r.send(state({ ball: loose({ u: 3, v: 0 }) }))
    const eased = r.run(1000 / 60).ball.u
    expect(eased).toBeGreaterThan(0.1)
    expect(eased).toBeLessThan(1.5)
    expect(r.run(1000).ball.u).toBeCloseTo(3, 1)
    r.send(state({ ball: loose({ u: -9, v: 0 }) }))
    expect(r.run(1000 / 60).ball.u).toBeCloseTo(-9, 1)
    const restart = { kind: 'corner', team: 1, u: -18, v: 12, taker: 4, readyAt: 1, latest: 3, deadline: 9 }
    r.send(state({ phase: 'restart', restart, ball: loose({ u: -18, v: 12 }) }))
    // It goes when the screen, a little behind, calls the restart.
    expect(r.run(300).ball.u).toBeCloseTo(-18, 1)
  })
})

describe('my acts', () => {
  const holding = () => seated({ owner: 1, ball: { ...still, u: -5.4, v: 3 } })

  test('a kick is sent with the tick I see and a yaw the room accepts, and launched at once', () => {
    const r = holding()
    expect(r.host.act({ kind: 'shot', yaw: Math.PI / 2 + Math.PI * 8, power: 0.5 })).toBe(true)
    const [sent] = r.world.sent
    expect(sent).toMatchObject({ type: 'match', action: 'act', kind: 'shot', n: 1, power: 0.5 })
    expect(sent.at).toBe(r.tickNow())
    expect(Math.abs(sent.yaw)).toBeLessThanOrEqual(Math.PI)
    const before = r.host.view(r.world.now)
    expect(before.events.at(-1)).toMatchObject({ kind: 'shot', slot: 1 })
    const view = r.run(200)
    expect(view.owner).toBe(-1)
    expect(Math.hypot(view.ball.u + 5.4, view.ball.v - 3)).toBeGreaterThan(2)
  })

  test('the room\u2019s echo of my kick is not told twice, and the ball never goes back', () => {
    const r = holding()
    r.host.act({ kind: 'pass', yaw: Math.PI / 2, power: 0 })
    let view = r.run(200)
    const out = (v) => Math.hypot(v.ball.u + 5.4, v.ball.v - 3)
    let far = out(view)
    // The room heard it 120 ms after the press.
    const { du, dv } = view.ball, pace = Math.hypot(du, dv)
    const s = state({
      ack: { 1: 1 }, epoch: 2,
      ball: { ...still, u: -5.4 + (du / pace) * pace * 0.08, v: 3 + (dv / pace) * pace * 0.08, du, dv },
      events: [{ n: 1, kind: 'pass', slot: 1, team: 0, u: 0, v: 0, power: 0 }],
    })
    r.send(s)
    for (let i = 0; i < 20; i++) {
      view = r.run(1000 / 60)
      expect(out(view)).toBeGreaterThanOrEqual(far - 0.02)
      far = out(view)
    }
    expect(view.events.filter((e) => e.kind === 'pass')).toHaveLength(1)
  })

  test('a refused kick eases the ball back', () => {
    const r = holding()
    r.host.act({ kind: 'pass', yaw: Math.PI / 2, power: 0 })
    r.run(100)
    r.send(state({ owner: 1, nak: { 1: 1 }, ball: { ...still, u: -5.4, v: 3 } }))
    const view = r.run(800)
    expect(view.owner).toBe(1)
    expect(Math.hypot(view.ball.u - view.players[1].u, view.ball.v - view.players[1].v)).toBeLessThan(1.2)
  })

  test('an unanswered kick is given up after 1.2 s', () => {
    const r = holding()
    r.host.act({ kind: 'pass', yaw: Math.PI / 2, power: 0 })
    for (let i = 0; i < 14; i++) {
      r.send(state({ owner: 1, ball: { ...still, u: -5.4, v: 3 } }))
      r.run(100)
    }
    expect(r.run(500).owner).toBe(1)
  })

  test('a press the ball has not reached is left to the room', () => {
    const r = seated({ ball: { ...still, u: 8, v: 8 } })
    expect(r.host.act({ kind: 'shot', yaw: 0, power: 1 })).toBe(true)
    expect(r.run(100).events).toEqual([])
    expect(r.world.sent).toHaveLength(1)
  })

  test('a tackle shows at once and numbers keep rising past the room\u2019s', () => {
    const r = seated()
    r.send(state({ ack: { 1: 40 } }))
    r.run(50)
    expect(r.host.act({ kind: 'slide', yaw: 0, power: 0 })).toBe(true)
    expect(r.world.sent[0].n).toBe(41)
    const view = r.run(100)
    expect(view.players[1].lunge).toMatchObject({ kind: 'slide' })
    expect(view.events.at(-1)).toMatchObject({ kind: 'slide', slot: 1 })
    r.send(state({ nak: { 1: 41 } }))
    expect(r.run(50).players[1].lunge).toBeUndefined()
  })

  test('a send that fails, or no seat, refuses the act', () => {
    const r = holding()
    r.world.sendOk = false
    expect(r.host.act({ kind: 'shot', yaw: 0, power: 1 })).toBe(false)
    const watcher = rig({ me: 33 })
    watcher.send(state())
    watcher.run(50)
    expect(watcher.host.act({ kind: 'shot', yaw: 0, power: 1 })).toBe(false)
  })

  test('the other commands are plain messages', () => {
    const r = holding()
    r.host.join(1)
    r.host.start()
    r.host.end()
    r.host.rematch()
    r.host.leave()
    expect(r.world.sent.map((m) => [m.action, m.team])).toEqual([
      ['join', 1], ['start', undefined], ['end', undefined], ['rematch', undefined], ['leave', undefined],
    ])
    expect(r.world.sent.every((m) => m.type === 'match')).toBe(true)
  })

  test('the menu shows without stopping the match', () => {
    const r = holding()
    r.host.pause('menu', true)
    expect(r.host.paused).toBe('menu')
    expect(r.run(50).paused).toBe('menu')
    r.host.pause('menu', false)
    expect(r.run(50).paused).toBeNull()
    expect(FLAGS.stunned).toBe(1)
  })
})

test('a lobby that grows draws nothing of the smaller court', () => {
  const r = rig()
  const small = assign(createMatch({ id: 'm1', format: 2, minutes: 3 }), 3, '7')
  r.send(small)
  r.run(200)
  // The same match and tick, with ten slots and me in another of them.
  const grown = resize(small, 5)
  const slot = grown.players.findIndex((p) => p.human === '7')
  expect(slot).toBeGreaterThan(small.players.length)
  r.send(grown)
  expect(r.run(20).players).toHaveLength(10)
  // Kicked off at once, a press still finds me.
  r.send({ ...grown, phase: 'live' })
  r.run(20)
  expect(() => r.host.act({ kind: 'shot', yaw: 0, power: 0.5 })).not.toThrow()
})
