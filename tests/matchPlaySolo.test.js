// The solo host: the sim run on this screen, by real time.
import { describe, expect, test } from 'vitest'
import { CATCH_UP, ME } from '../src/matchPlay/solo.js'
import { SAVE_KEY, loadMatch } from '../src/matchPlay/save.js'
import { TIMES, V } from '../src/match/config.js'
import { spotOf } from '../src/match/state.js'
import { takerSpot } from '../src/match/restarts.js'
import { toPitch } from '../src/gameplay/soccer.js'
import { rig } from './matchPlayRig.js'

const near = (a, b) => {
  expect(a[0]).toBeCloseTo(b.u)
  expect(a[1]).toBeCloseTo(b.v)
}

/** A started match that has kicked off and is in play. */
function playing(more) {
  const r = rig(more)
  r.host.start()
  r.run(3.2)
  r.host.act({ kind: 'pass', yaw: r.player.yaw, power: 0 })
  r.run(7)
  return r
}

describe('setting up', () => {
  test('seats the person outfield in orange, in the lobby', () => {
    const view = rig().frame()
    expect(view).toMatchObject({ phase: 'lobby', me: 1, minutes: 3, halves: 2 })
    expect(view.players[1]).toMatchObject({ team: 0, role: 'field', human: ME, me: true })
    expect(view.players.filter((p) => p.human)).toHaveLength(1)
  })

  test('takes the choices made and can change side before the start', () => {
    const { host, frame } = rig({ choice: { pitch: 1, format: 5, level: 2, minutes: 5, team: 1 } })
    expect(frame()).toMatchObject({ me: 6, minutes: 5, level: 2 })
    expect(frame().court).toMatchObject({ pitch: 1, format: 5 })
    expect(host.join(0)).toBe(true)
    expect(frame().me).toBe(1)
    host.start()
    expect(host.join(1)).toBe(false)
  })

  test('refuses choices the sim does not know', () => {
    expect(() => rig({ choice: { format: 4 } })).toThrow()
    expect(() => rig({ choice: { minutes: 99 } })).toThrow()
  })

  test('starting stands the person on their place and counts down', () => {
    const r = rig()
    expect(r.host.start()).toBe(true)
    const view = r.frame(0)
    expect(view.phase).toBe('countdown')
    expect(r.world.placed).toHaveLength(1)
    near(toPitch(0, r.player.x, r.player.z), view.players[1])
    expect(r.host.start()).toBe(false)
  })
})

describe('time', () => {
  test('advances one tick for every sixtieth of a second', () => {
    const r = rig()
    r.host.start()
    expect(r.frame(0).tick).toBe(0)
    expect(r.run(1).tick).toBe(60)
  })

  test('keeps the part of a tick left over on a fast screen', () => {
    const r = rig()
    r.host.start()
    r.frame(0)
    let view
    for (let i = 0; i < 120; i++) view = r.frame(1000 / 120)
    expect(view.tick).toBe(60)
  })

  test('catches up only so far after a stall and drops the rest', () => {
    const r = rig()
    r.host.start()
    r.frame(0)
    expect(r.frame(5000).tick).toBe(CATCH_UP)
    expect(r.frame().tick).toBe(CATCH_UP + 1)
  })

  test('stands still while the menu is up, and does not catch up after', () => {
    const r = rig()
    r.host.start()
    r.run(0.5)
    r.host.pause('menu', true)
    expect(r.run(2)).toMatchObject({ tick: 30, paused: 'menu' })
    expect(r.host.act({ kind: 'shot', yaw: 0, power: 0 })).toBe(false)
    r.host.pause('menu', false)
    expect(r.frame(2000)).toMatchObject({ tick: 30, paused: null })
    expect(r.frame().tick).toBe(31)
  })

  test('pauses while the tab is hidden', () => {
    const r = rig()
    r.host.start()
    r.run(0.5)
    r.doc.hidden = true
    r.doc.listeners.visibilitychange()
    expect(r.run(1)).toMatchObject({ tick: 30, paused: 'menu' })
    r.doc.hidden = false
    r.doc.listeners.visibilitychange()
    r.host.pause('menu', false)
    r.frame()
    expect(r.frame().tick).toBeGreaterThan(30)
  })
})

describe('the person', () => {
  test('is wherever the player is, moving as fast as they moved', () => {
    const r = rig()
    r.host.start()
    r.run(3.2)
    r.stand(-6, 3, 0, 1)
    r.frame()
    let view
    for (let i = 1; i <= 30; i++) {
      r.stand(-6, 3 + i * 0.1, 0, 1)
      view = r.frame()
    }
    const me = view.players[view.me]
    expect(me.u).toBeCloseTo(-6)
    expect(me.v).toBeCloseTo(6)
    expect(me.speed).toBeCloseTo(6)
    expect(me.fv).toBeCloseTo(1)
  })

  test('is not thought to have run when they have jumped', () => {
    const r = playing()
    r.stand(-10, -8)
    r.frame()
    r.stand(10, 8)
    const view = r.frame()
    expect(view.players[view.me].speed).toBe(0)
  })

  test('stays put in the match while the player cannot play', () => {
    const r = playing()
    r.stand(-10, -8)
    r.run(0.2)
    r.world.away = true
    r.stand(40, 40)
    const view = r.run(0.5)
    expect(view.players[view.me].u).toBeCloseTo(-10)
    expect(view.players[view.me].speed).toBe(0)
  })

  test('is stood on their place again for a kickoff', () => {
    const r = rig()
    r.host.start()
    r.stand(5, 5)
    const view = r.run(3.2)
    expect(view.restart.kind).toBe('kickoff')
    expect(r.world.placed.length).toBeGreaterThan(1)
    near(toPitch(0, r.player.x, r.player.z), view.players[view.me])
    near(toPitch(0, r.player.x, r.player.z), takerSpot(r.host.state()))
  })

  test('is stood behind the ball to take a throw', () => {
    const r = playing()
    const s = r.host.state()
    const out = {
      ...s, phase: 'live', restart: null, taken: null, owner: -1,
      ball: { u: 0, v: 11.9, h: 0.17, du: 0, dv: 9, dh: 0 },
      touches: [{ slot: 4, team: 1, kind: 'pass', tick: s.tick }],
      players: s.players.map((p) => ({ ...p, u: p.u, v: -8 })),
    }
    const resumed = rig({ state: out })
    resumed.stand(0, 6)
    resumed.host.start()
    resumed.stand(0, 6)
    const view = resumed.run(0.2)
    expect(view.restart).toMatchObject({ kind: 'throwin', mine: true })
    near(toPitch(0, resumed.player.x, resumed.player.z), takerSpot(resumed.host.state()))
  })

  test('is held back from a restart that is not theirs', () => {
    const r = rig({ choice: { team: 1 } })
    r.host.start()
    r.run(3.2)
    const [u, v] = r.host.constrain(0.5, 0.5)
    expect(Math.hypot(u, v)).toBeCloseTo(4)
    r.run(8)
    expect(r.host.constrain(0.5, 0.5)).toEqual([0.5, 0.5])
  })
})

describe('actions', () => {
  test('kicks the way the yaw points, numbering each press', () => {
    const r = rig()
    r.host.start()
    const kickoff = r.run(4.2)
    expect(kickoff.restart.mine).toBe(true)
    expect(r.host.act({ kind: 'pass', yaw: r.player.yaw, power: 0 })).toBe(true)
    expect(r.host.state().ack[1]).toBe(1)
    expect(r.frame().events.map((e) => e.kind)).toContain('pass')
  })

  test('ignores nonsense', () => {
    const { host } = rig()
    host.start()
    expect(host.act({ kind: 'punt', yaw: 0 })).toBe(false)
    expect(host.act({ kind: 'shot', yaw: NaN })).toBe(false)
    expect(host.act()).toBe(false)
  })
})

describe('saving', () => {
  const kept = (r) => JSON.parse(r.storage.getItem(SAVE_KEY))

  test('keeps the match every three seconds and as the page goes', () => {
    const r = rig()
    r.host.start()
    r.run(1)
    const first = kept(r)
    expect(first).toMatchObject({ v: V })
    r.run(1)
    expect(kept(r).state.tick).toBe(first.state.tick)
    r.run(2.5)
    expect(kept(r).state.tick).toBeGreaterThan(first.state.tick)
    r.run(0.5)
    r.win.listeners.pagehide()
    expect(kept(r).state.tick).toBe(r.host.state().tick)
    expect(kept(r).at).toBe(r.world.wall)
  })

  test('is picked up where it was within five minutes, and not after', () => {
    const r = playing()
    r.win.listeners.pagehide()
    const state = loadMatch(r.storage, r.world.wall + 60_000)
    expect(state).toEqual(r.host.state())
    expect(loadMatch(r.storage, r.world.wall + 5 * 60_000 + 1)).toBeNull()
    const again = rig({ state })
    again.host.start()
    const view = again.frame(0)
    expect(view.tick).toBe(state.tick)
    expect(view.phase).toBe(state.phase)
    near(toPitch(0, again.player.x, again.player.z), state.players[1])
    expect(again.run(1).tick).toBe(state.tick + 60)
  })

  test('is not offered if it is another version, broken or not saved at all', () => {
    const r = playing()
    r.win.listeners.pagehide()
    const good = kept(r)
    const load = (text) => {
      r.storage.setItem(SAVE_KEY, text)
      return loadMatch(r.storage, r.world.wall)
    }
    expect(load(JSON.stringify({ ...good, v: V + 1 }))).toBeNull()
    expect(load(JSON.stringify({ ...good, state: { ...good.state, players: [] } }))).toBeNull()
    expect(load(JSON.stringify({ ...good, state: { ...good.state, pitch: 9 } }))).toBeNull()
    expect(load('{')).toBeNull()
    expect(load('null')).toBeNull()
    r.storage.removeItem(SAVE_KEY)
    expect(loadMatch(r.storage, r.world.wall)).toBeNull()
    expect(loadMatch(undefined, 0)).toBeNull()
  })

  test('is forgotten when the person leaves, along with the listeners', () => {
    const r = playing()
    r.host.leave()
    expect(r.storage.getItem(SAVE_KEY)).toBeNull()
    expect(r.doc.listeners).toEqual({})
    expect(r.win.listeners).toEqual({})
  })

  test('is forgotten at full time, when the clock stops', () => {
    const r = playing({ choice: { minutes: 1 } })
    const s = r.host.state()
    const late = rig({
      state: { ...s, opts: { ...s.opts, halves: 1 }, phase: 'live', restart: null, played: 3599, added: 0 },
    })
    late.host.start()
    let removals = 0
    const remove = late.storage.removeItem
    late.storage.removeItem = (k) => {
      removals++
      remove(k)
    }
    expect(late.run(1).phase).toBe('fulltime')
    expect(late.storage.getItem(SAVE_KEY)).toBeNull()
    expect(removals).toBe(1)
  })

  test('works with no storage at all', () => {
    const r = rig({ storage: { setItem: () => { throw Error('full') }, removeItem: () => { throw Error('no') } } })
    r.host.start()
    expect(() => r.run(1)).not.toThrow()
    expect(() => r.host.leave()).not.toThrow()
  })
})

describe('playing again', () => {
  test('starts a fresh match with the same choices', () => {
    const r = playing({ choice: { level: 1, team: 1, minutes: 2 } })
    const before = r.host.view(r.world.now)
    r.host.pause('menu', true)
    r.host.restart()
    const view = r.frame(0)
    expect(view).toMatchObject({ phase: 'countdown', tick: 0, score: [0, 0], level: 1, minutes: 2, me: before.me, paused: null })
    expect(view.id).not.toBe(before.id)
    near(toPitch(0, r.player.x, r.player.z), spotOf(r.host.state(), view.me))
    expect(r.run(TIMES.countdown / 60 + 0.1).restart.kind).toBe('kickoff')
  })
})
