// What makes the CPU players a match for a person: finishing, supporting and
// marking, and a keeper who stays at home.
import { describe, expect, test, vi } from 'vitest'
import { carrier } from '../src/match/cpuBall.js'
import { choose } from '../src/match/cpuPlan.js'
import { keepingOf } from '../src/match/cpuSense.js'
import { cpu } from '../src/match/cpu.js'
import { court } from '../src/match/court.js'
import { keeper } from '../src/match/keeper.js'
import { parried } from '../src/match/keeperShot.js'
import { kickFor, laneSafe } from '../src/match/kicks.js'
import { possession } from '../src/match/control.js'
import { runRestart, setRestart } from '../src/match/restarts.js'
import { createMatch } from '../src/match/state.js'
import { LEVELS, ticks } from '../src/match/config.js'
import { ballRadius } from '../src/gameplay/soccer.js'

// Whole matches are simulated here, which a busy machine cannot do in 5 s.
vi.setConfig({ testTimeout: 60000 })

const field = court(0, 3)
const L = field.halfLength
const ball = (u, v, more = {}) => ({ u, v, h: ballRadius, du: 0, dv: 0, dh: 0, ...more })
const set = (s, slot, patch) =>
  ({ ...s, players: s.players.map((p, i) => (i === slot ? { ...p, ...patch } : p)) })
const park = [[-17, -11], [-10, 11], [-8, 11], [17, 11], [10, 11], [8, 11]]

// A live 3 a side match, everyone parked until a test places them. Slots 0 and
// 3 keep goal; team 0 attacks toward +u.
function live(opts = {}) {
  const base = createMatch({ seed: 3, level: 1, ...opts })
  const players = base.players.map((p, i) => ({ ...p, u: park[i][0], v: park[i][1] }))
  // A carrier in slot 1 is due to think on this tick.
  return { ...base, phase: 'live', tick: 999, played: 100, players }
}
function carrying(s, slot, at, held) {
  const placed = set(s, slot, { fu: s.players[slot].team ? -1 : 1, fv: 0, ...at })
  const p = placed.players[slot]
  return { ...placed, ball: ball(p.u + p.fu * 0.55, p.v), owner: slot, ownedAt: s.tick - held }
}
const lastKind = (s) => s.events.at(-1)?.kind

describe('a CPU finishing', () => {
  test('aims just inside the far post', () => {
    let s = carrying(live({ level: 2 }), 1, { u: 12, v: 0 }, 120)
    s = set(s, 3, { u: L - 1, v: -0.5 })
    const out = carrier(s, field)
    expect(lastKind(out)).toBe('shot')
    const across = out.ball.v + (out.ball.dv * (L - out.ball.u)) / out.ball.du
    expect(across).toBeGreaterThan(1.7)
    expect(across).toBeLessThan(field.goalHalf)
  })

  test('takes the ball closer while there is grass ahead, but not when pressed', () => {
    const far = set(carrying(live(), 1, { u: L - 11, v: 0 }, 120), 3, { u: L - 1, v: -0.5 })
    expect(lastKind(carrier(far, field))).not.toBe('shot')
    const pressed = set(far, 4, { u: L - 13, v: 0.5 })
    expect(lastKind(carrier(pressed, field))).toBe('shot')
  })

  test('counts on a person springing across a pass from standing', () => {
    const lane = (human) => laneSafe({ u: 0, v: 0 }, { u: 8, v: 0 }, [{ u: 5, v: 2.5, du: 0, dv: 0, human }], 10)
    expect(lane(null)).toBe(true)
    expect(lane('ann')).toBe(false)
  })
})

describe('a CPU away from the ball', () => {
  test('turns to its own side\'s pass almost at once', () => {
    let s = set(live({ level: 0 }), 2, { u: 6, v: 0, think: { job: 'support', u: 12, v: 8, epoch: 4, noticed: 0 } })
    s = { ...s, epoch: 5, ball: ball(0, 0, { du: 9 }), touches: [{ slot: 1, team: 0, kind: 'pass', tick: s.tick }] }
    for (let i = 0; i < ticks(0.2); i++) s = cpu({ ...s, tick: s.tick + 1 })
    expect(s.players[2].think.epoch).toBe(5)
  })

  test('shadows a person off the ball, closer on a harder level', () => {
    const marking = (level) => {
      let s = carrying(live({ level }), 2, { u: -4, v: -6 }, 60)
      s = set(s, 1, { u: 4, v: 8, human: 'ann' })
      s = set(set(s, 4, { u: -2, v: -6 }), 5, { u: 8, v: 0 })
      const plan = choose(s, field, s.players[5])
      expect(plan.job).toBe('cover')
      return Math.hypot(plan.u - 4, plan.v - 8)
    }
    expect(marking(2)).toBeLessThan(marking(0))
    expect(marking(2)).toBeLessThan(3.5)
  })

  test('cannot get the ball off a person\'s CPU foe any sooner than the level allows', () => {
    const robbedAt = (level) => {
      let s = set(carrying(live({ level }), 4, { u: 0, v: 0 }, 0), 1, { u: -0.6, v: 0, human: 'ann' })
      for (let i = 1; i < ticks(2); i++) {
        s = possession({ ...s, tick: s.tick + 1 })
        if (s.owner !== 4) return i
      }
      return Infinity
    }
    expect(robbedAt(0)).toBe(LEVELS[0].guard)
    expect(robbedAt(2)).toBe(LEVELS[2].guard)
  })
})

describe('the CPU keeper', () => {
  const line = -L
  const run = (s, n) => {
    for (let i = 0; i < n; i++) s = keeper({ ...s, tick: s.tick + 1 }, 0)
    return s
  }

  test('does not rush far off his line at someone coming through', () => {
    const s = run(carrying(set(live(), 0, { u: line + 1, v: 0 }), 4, { u: line + 6.4, v: 0 }, 60), 90)
    expect(s.players[0].u - line).toBeLessThan(1.9)
  })

  test('goes down on a ball brought to his feet, though not at once', () => {
    const at = (held) => carrying(set(live(), 0, { u: line + 1, v: 0 }), 4, { u: line + 2.3, v: 0 }, held)
    expect(run(at(ticks(0.1)), 1).owner).toBe(4)
    expect(run(at(ticks(0.5)), 1)).toMatchObject({ owner: 0, hands: true })
  })

  test('stays home for a loose ball a rival reaches as soon', () => {
    let s = set(set(live(), 0, { u: line + 1, v: 0 }), 4, { u: line + 7, v: 0 })
    s = run({ ...s, ball: ball(line + 4, 0) }, 30)
    expect(s.players[0].u - line).toBeLessThan(1.5)
  })

  test('matches the one people face on a side they play on, and is never a poor one', () => {
    const played = (level) => set(live({ level }), 1, { human: 'ann' })
    expect(keepingOf(played(2), 0)).toBe(LEVELS[2])
    expect(keepingOf(played(0), 0)).toBe(LEVELS[1])
    expect(keepingOf(played(0), 1)).toBe(LEVELS[0])
  })

  test('throws more softly than a lob from the grass', () => {
    const s = set(carrying(live(), 0, { u: line + 1.5, v: 0 }, 60), 2, { u: -6, v: 0 })
    const aim = { kind: 'lob', fu: 1, fv: 0, power: 0.5 }
    const pace = (hands) => kickFor({ ...s, hands }, 0, aim).du
    expect(pace(true)).toBeLessThan(pace(false) * 0.8)
  })

  test('cannot be charged down as he lets go', () => {
    const released = (ago) => {
      const s = set(live(), 4, { u: line + 2.4, v: 0 })
      const touches = [
        { slot: 0, team: 0, kind: 'catch', tick: s.tick - 60 }, { slot: 0, team: 0, kind: 'pass', tick: s.tick - ago },
      ]
      return possession({ ...s, touches, ball: ball(line + 1.8, 0, { du: 14, h: 1 }) }).touches.at(-1).slot
    }
    expect(released(1)).toBe(0)
    expect(released(ticks(0.5))).toBe(4)
  })

  test('parries out to the side rather than back to the middle', () => {
    const out = parried(ball(L - 0.5, 0.5, { du: 22 }), { u: L - 1, v: 0 }, field, 1, 0.5)
    expect(Math.abs(out.dv)).toBeGreaterThan(Math.abs(out.du))
  })

  test('lifts his goal kick over a person waiting for it', () => {
    const taken = (human) => {
      const placed = set(set(live(), 0, { u: line + 1.4, v: 0 }), 4, { u: line + 7, v: 2, human })
      let s = setRestart(set(placed, 1, { u: line + 12, v: 4 }), { kind: 'goalkick', team: 0, u: line + 2, v: 0 })
      s = runRestart({ ...s, tick: s.restart.deadline })
      return lastKind(s)
    }
    expect(taken(null)).toBe('pass')
    expect(taken('ann')).toBe('lob')
  })
})

describe('a person shooting first time', () => {
  const headings = (owned) => Array.from({ length: 20 }, (_, i) => {
    let s = set(live({ seed: i + 1 }), 1, { u: -6, v: 0, human: 'ann' })
    s = { ...s, ball: ball(-5.45, 0), owner: owned ? 1 : -1 }
    const k = kickFor(s, 1, { kind: 'shot', fu: 0, fv: 1, power: 0.8 })
    return (Math.atan2(k.du, k.dv) * 180) / Math.PI
  })
  const spread = (all) => Math.max(...all) - Math.min(...all)

  test('is less sure of the aim than one with the ball under control', () => {
    expect(spread(headings(true))).toBeCloseTo(0)
    expect(spread(headings(false))).toBeGreaterThan(8)
  })
})
