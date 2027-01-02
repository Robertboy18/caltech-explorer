// How it plays: keepers that can be beaten, carriers that keep the ball,
// tackles that bite, and restarts people can follow.
import { describe, expect, test, vi } from 'vitest'
import { act } from '../src/match/act.js'
import { carrier, kickAt, options } from '../src/match/cpuBall.js'
import { chase, presser } from '../src/match/cpuPlan.js'
import { court, inBox } from '../src/match/court.js'
import { keeper } from '../src/match/keeper.js'
import { setRestart, takerSpot } from '../src/match/restarts.js'
import { step } from '../src/match/sim.js'
import { assign, createMatch } from '../src/match/state.js'
import { SPEED, TIMES, ticks } from '../src/match/config.js'
import { ballRadius } from '../src/gameplay/soccer.js'

// Whole matches are simulated here, which a busy machine cannot do in 5 s.
vi.setConfig({ testTimeout: 60000 })

const field = court(0, 3)
const L = field.halfLength
const gap = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)
const ball = (u, v, more = {}) => ({ u, v, h: ballRadius, du: 0, dv: 0, dh: 0, ...more })
const set = (s, slot, patch) =>
  ({ ...s, players: s.players.map((p, i) => (i === slot ? { ...p, ...patch } : p)) })
const park = [[-17, -11], [-10, 11], [-8, 11], [17, 11], [10, 11], [8, 11]]

// A live 3 a side match of CPUs, everyone parked until a test places them.
function live(opts = {}) {
  const base = createMatch({ seed: 3, level: 1, ...opts })
  const players = base.players.map((p, i) => ({ ...p, u: park[i][0], v: park[i][1] }))
  return { ...base, phase: 'live', tick: 1000, played: 100, players }
}
/** The same match with a slot holding the ball at its feet for `held` ticks. */
function carrying(s, slot, at, held, more = {}) {
  const placed = set(s, slot, { ...at, fu: at.fu ?? (s.players[slot].team ? -1 : 1), fv: 0, ...more })
  const p = placed.players[slot]
  return { ...placed, ball: ball(p.u + p.fu * 0.55, p.v), owner: slot, ownedAt: s.tick - held }
}
const struckBy = (before, after) => after.events.slice(before.events.length).map((e) => e.kind)

describe('a placed shot against a set keeper', () => {
  /** How one person's standing shot ends: 'goal', or anything else. */
  function shoot(level, seed, dist, v, power) {
    let s = assign(createMatch({ seed, tick: 1000, level }), 1, 'you')
    const u = L - dist
    const players = s.players.map((p) =>
      p.slot === 1 ? { ...p, u: u - 0.6, v, fu: 1, fv: 0 }
        : p.slot === 3 ? { ...p, u: L - 1, v: v / dist, fu: -1, fv: 0 }
          : { ...p, u: -L + 2 + p.slot, v: -field.halfWidth + 1 })
    s = { ...s, phase: 'live', players, owner: 1, ownedAt: 900, ball: ball(u, v) }
    const input = { bodies: { 1: { u: u - 0.6, v, du: 0, dv: 0, fu: 1, fv: 0 } } }
    for (let i = 0; i < 40; i++) s = step(s, input)
    const du = dist, dv = (v > 0 ? -1 : 1) * field.goalHalf * 0.7 - v, d = Math.hypot(du, dv)
    s = act(s, 1, { kind: 'shot', fu: du / d, fv: dv / d, power, n: 1, at: s.tick }).state
    for (let i = 0; i < ticks(2) && !s.score[0] && s.owner !== 3 && !s.restart; i++) s = step(s, input)
    return s.score[0] ? 'goal' : 'not'
  }
  const scored = (level) => {
    let goals = 0, taken = 0
    for (let seed = 1; seed <= 10; seed++)
      for (const dist of [7, 9])
        for (const v of [-6, -2, 2, 6])
          for (const power of [0.5, 0.85]) {
            taken++
            if (shoot(level, seed, dist, v, power) === 'goal') goals++
          }
    return goals / taken
  }

  test('beats an Easy one often enough, and a Hard one less', () => {
    const easy = scored(0), hard = scored(2)
    expect(easy).toBeGreaterThan(0.1)
    expect(easy).toBeLessThan(0.5)
    expect(hard).toBeLessThan(easy)
  })
})

describe('a shot of middling pace', () => {
  // 19.5 m/s, a half charged shot, straight at a set keeper from 6 m.
  const struck = (level) => {
    let s = live({ level })
    s = set(s, 3, { u: L - 1, v: 0, fu: -1, fv: 0 })
    s = {
      ...s, ball: ball(L - 6, 0, { du: 19.5, dh: 1.5 }), epoch: 1,
      touches: [{ slot: 1, team: 0, kind: 'shot', tick: s.tick - 30 }],
    }
    for (let i = 0; i < 40 && !s.events.some((e) => e.kind === 'save' || e.kind === 'catch'); i++) s = step(s)
    return s.events.at(-1).kind
  }

  test('is pushed away on Easy and held by a better keeper', () => {
    expect(struck(0)).toBe('save')
    expect(struck(2)).toBe('catch')
  })
})

describe('a CPU with the ball', () => {
  // Far from goal, a free mate ahead, and an opponent 1.5 m away.
  const spare = (level, held) => {
    let s = carrying(live({ level }), 1, { u: -8, v: 0 }, held)
    s = set(s, 2, { u: -1, v: 6 })
    return set(s, 4, { u: -6.5, v: 0 })
  }

  test.each([0, 1, 2])('takes its time over it unless someone is on top of it, level %i', (level) => {
    for (let held = 1; held < ticks(0.55); held++) {
      const s = spare(level, held)
      expect(carrier(s, field)).toBe(s)
    }
  })

  test('lets go sooner with an opponent within a metre, but never at once', () => {
    const closed = (held) => set(spare(2, held), 4, { u: -8.9, v: 0 })
    for (let held = 1; held < ticks(0.28); held++) {
      const s = closed(held)
      expect(carrier(s, field)).toBe(s)
    }
    const s = closed(ticks(0.28))
    expect(carrier(s, field).owner).toBe(-1)
  })

  test('does not lob into the player pressing it', () => {
    const s = set(carrying(live(), 1, { u: -14, v: 0 }, 40), 4, { u: -12.4, v: 0.3 })
    expect(kickAt(s, 1, 'lob', { u: L, v: 0 })).toBe(s)
    expect(kickAt(s, 1, 'lob', { u: -14, v: 10 })).not.toBe(s)
  })

  test('does not roll a pass within a foot\'s reach of the player closing in', () => {
    let s = carrying(live(), 1, { u: -8, v: 0 }, 60)
    s = set(set(s, 2, { u: 2, v: 0 }), 4, { u: -6.6, v: 0.8 })
    const out = carrier(s, field)
    const passed = out !== s && out.events.at(-1).kind === 'pass'
    const towards4 = passed && Math.abs(Math.atan2(out.ball.dv, out.ball.du) - Math.atan2(0.8, 0.85)) < 0.6
    expect(passed && towards4).toBe(false)
    expect(options(s, field, s.players[1]).find((c) => c.mate.slot === 2).safe).toBe(false)
  })

  test('waits for a caller whose lane is blocked rather than lobbing to them', () => {
    let s = carrying(live(), 1, { u: -8, v: 0 }, 60)
    s = set(s, 2, { u: 4, v: 0, human: 'ann', callUntil: s.tick + TIMES.call })
    s = set(s, 4, { u: -2, v: 0 })
    expect(carrier(s, field)).toBe(s)
  })
})

describe('the CPU keeper with the ball', () => {
  const holding = (held) => {
    let s = set(live(), 0, { u: -L + 1.5, v: 0, fu: 1, fv: 0 })
    s = set(set(s, 1, { u: -6, v: 6 }), 2, { u: -6, v: -6 })
    s = set(set(s, 4, { u: -9, v: 4.5 }), 5, { u: -9, v: -4.5 })
    return { ...s, owner: 0, hands: true, ownedAt: s.tick - held, ball: ball(-L + 1.9, 0, { h: 1 }) }
  }

  test('rolls it out instead of hoofing it', () => {
    const s = holding(TIMES.keeperHold)
    expect(struckBy(s, keeper(s, 0))).toEqual(['pass'])
  })

  test('rolls it to a person calling for it', () => {
    let s = set(holding(ticks(0.8)), 4, { u: 16, v: 11 })
    s = set(s, 5, { u: 16, v: -11 })
    s = set(s, 2, { human: 'ann', callUntil: s.tick + TIMES.call })
    const out = keeper(s, 0)
    expect(struckBy(s, out)).toEqual(['pass'])
    expect(out.ball.dv).toBeLessThan(0)
  })

  test.each([0.6, 1.5, 3])('never rolls it into a person %f m in front of him', (ahead) => {
    for (let seed = 1; seed <= 12; seed++) {
      let s = { ...holding(TIMES.keeperHold), seed }
      // Standing right on the way to one of the mates.
      s = set(s, 4, { u: -L + 1.5 + ahead * 0.87, v: ahead * 0.5, human: 'ann' })
      s = set(s, 5, { u: -L + 1.5 + ahead * 0.87, v: -ahead * 0.5, human: 'bo' })
      const out = keeper(s, 0)
      expect(struckBy(s, out)).toEqual(['lob'])
    }
  })

  test('is given room by opponents', () => {
    let s = set(holding(0), 4, { u: -L + 3, v: 3 })
    s = { ...s, players: s.players.map((p) => (p.slot === 0 ? p : { ...p, stun: 0 })) }
    for (let i = 0; i < ticks(1); i++) s = step({ ...s, ownedAt: s.tick })
    for (const p of s.players.filter((q) => q.team === 1 && q.role === 'field'))
      expect(inBox(field, -1, p.u, p.v)).toBe(false)
  })
})

describe('tackles', () => {
  // Slot 4 lunges at the ball slot 1 has had for two seconds.
  const lunging = (kind, over = {}) => {
    let s = carrying(live(), 1, { u: 0, v: 0 }, 120, { human: 'a' })
    s = set(s, 4, { u: 1.9, v: 0, fu: -1, fv: 0, human: 'b' })
    s = { ...s, ...over }
    return act(s, 4, { kind, fu: -1, fv: 0, power: 0, n: 1, at: s.tick }).state
  }
  const stand = (s, n) => {
    for (let i = 0; i < n; i++) {
      const bodies = {}
      for (const p of s.players.filter((q) => q.human !== null)) {
        const run = p.lunge && s.tick < p.lunge.until ? SPEED.sprint : 0
        const du = run * (p.lunge?.fu ?? 0), dv = run * (p.lunge?.fv ?? 0)
        bodies[p.slot] = { u: p.u + du / 60, v: p.v + dv / 60, du, dv, fu: p.fu, fv: p.fv }
      }
      s = step(s, { bodies })
    }
    return s
  }

  test.each(['tackle', 'slide'])('a %s that reaches the ball knocks it loose', (kind) => {
    const s = stand(lunging(kind), ticks(0.3))
    expect(s.touches.some((t) => t.slot === 4 && t.kind === 'tackle')).toBe(true)
    expect(s.players[1].noKick).toBeGreaterThan(1000)
    expect(s.players[4].lunge?.hit ?? true).toBe(true)
  })

  test('cannot rob a ball just won, or one in a keeper\'s hands', () => {
    expect(stand(lunging('tackle', { ownedAt: 1000 }), ticks(0.3)).owner).toBe(1)
    let s = carrying(live(), 3, { u: 14, v: 0 }, 0)
    s = { ...set(s, 1, { u: 12, v: 0, human: 'a' }), hands: true }
    s = act(s, 1, { kind: 'slide', fu: 1, fv: 0, power: 0, n: 1, at: s.tick }).state
    expect(stand(s, ticks(0.3)).owner).toBe(3)
  })

  test('a slide that misses leaves the player on the ground', () => {
    let s = set({ ...live(), ball: ball(0, 8) }, 4, { u: 0, v: 0, human: 'b' })
    s = act(s, 4, { kind: 'slide', fu: 1, fv: 0, power: 0, n: 1, at: s.tick }).state
    s = stand(s, TIMES.slide)
    expect(s.players[4].stun).toBe(s.tick + TIMES.stun)
  })

  test('the presser cuts off a carrier rather than following it', () => {
    let s = carrying(live(), 1, { u: 0, v: 0 }, 60, { du: 0, dv: 6, fu: 0, fv: 1 })
    s = set({ ...s, ball: ball(0, 0.7, { dv: 6 }) }, 4, { u: 6, v: 0 })
    expect(chase(s, field, s.players[4]).v).toBeGreaterThan(2)
  })
})

describe('a CPU that has just passed', () => {
  const passed = (ago) => {
    let s = set(set(live(), 1, { u: 0, v: 0 }), 2, { u: 9, v: 9 })
    return {
      ...s, ball: ball(1, 0, { du: 3 }), touches: [{ slot: 1, team: 0, kind: 'pass', tick: s.tick - ago }],
    }
  }

  test('leaves its own pass to others for a second', () => {
    const soon = passed(30)
    expect(presser(soon, field, 0)).toBe(2)
    let s = soon
    for (let i = 0; i < 20; i++) s = step(s)
    expect(s.owner).not.toBe(1)
    expect(presser(passed(ticks(1.5)), field, 0)).toBe(1)
  })
})

describe('restarts are walked, not jumped', () => {
  const jumps = (s, until) => {
    const long = []
    while (s.tick < until) {
      const next = step(s)
      for (const p of next.players)
        if (gap(p, s.players[p.slot]) > 0.6) long.push([next.tick, p.slot, gap(p, s.players[p.slot])])
      s = next
    }
    return { s, long }
  }

  test('the CPU taker runs to the ball and takes it once there', () => {
    const open = setRestart(live(), { kind: 'throwin', team: 0, u: 9, v: -field.halfWidth })
    const { taker, deadline } = open.restart
    expect(gap(open.players[taker], takerSpot(open))).toBeGreaterThan(5)
    expect(deadline - open.tick).toBeGreaterThan(TIMES.cpuTake)
    const before = jumps(open, deadline - 1)
    expect(before.long).toEqual([])
    expect(before.s.phase).toBe('restart')
    expect(gap(before.s.players[taker], takerSpot(open))).toBeLessThan(0.4)
    expect(jumps(before.s, deadline + 2).s.phase).toBe('live')
  })

  test('opponents too near the spot run out of the gap', () => {
    const near = set(live(), 4, { u: 1, v: field.halfWidth - 1 })
    const open = setRestart(near, { kind: 'throwin', team: 0, u: 0, v: field.halfWidth })
    expect(open.players[4]).toMatchObject({ u: 1, v: field.halfWidth - 1 })
    const { s, long } = jumps(open, open.tick + TIMES.restartReady)
    expect(long).toEqual([])
    expect(gap(s.players[4], open.restart)).toBeGreaterThanOrEqual(field.gap - 0.05)
  })

  test('stepping at the box from its side does not throw a player to its front', () => {
    const kick = setRestart(live(), { kind: 'goalkick', team: 1, u: L - 2, v: 0 })
    const beside = set(kick, 1, { u: L - 2, v: field.boxHalf + 0.05, du: 0, dv: -8 })
    const chasing = { ...beside, players: beside.players.map((p) =>
      (p.slot === 1 ? { ...p, think: { job: 'press', u: L - 2, v: 0, epoch: beside.epoch, noticed: 0 } } : p)) }
    const { s, long } = jumps(chasing, chasing.tick + 30)
    expect(long).toEqual([])
    expect(inBox(field, 1, s.players[1].u, s.players[1].v)).toBe(false)
  })

  test('after a goal everyone walks back and no one is thrown across', () => {
    let s = set(live(), 1, { u: 12, v: 3 })
    s = { ...set(s, 4, { u: 15, v: -2 }), ball: ball(L + 0.1, 0, { du: 8 }) }
    s = step(s)
    expect(s.phase).toBe('goal')
    const after = jumps(s, s.until + ticks(4))
    expect(after.long).toEqual([])
    expect(after.s.phase).toBe('live')
  })
})
