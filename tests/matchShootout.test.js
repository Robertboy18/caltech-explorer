// A draw: it stands, or goes to extra time and a shootout.
import { describe, expect, test, vi } from 'vitest'
import { step } from '../src/match/sim.js'
import { act } from '../src/match/act.js'
import { referee, start } from '../src/match/referee.js'
import { keepOut, takerSpot } from '../src/match/restarts.js'
import { winnerOf } from '../src/match/shootout.js'
import { createMatch, summary, assign } from '../src/match/state.js'
import { packFrame, unpackFrame } from '../src/match/wire.js'
import { TIMES, ticks } from '../src/match/config.js'
import { c, live, rule, set } from './matchLawsRig.js'

vi.setConfig({ testTimeout: 60000 })

const minute = ticks(60)
const ending = (period, score = [1, 1], opts = { decider: true }) => {
  // Ends swap with every period, and everyone with them.
  const way = period % 2 ? 1 : -1
  const made = live(opts)
  const players = made.players.map((p) => ({ ...p, u: p.u * way }))
  const s = { ...made, players, period, score, sides: [way, -way] }
  const long = period > s.opts.halves ? TIMES.extraTime : s.opts.minutes * minute
  return rule({ ...s, played: long - 1 })
}
const resume = (s) => referee({ ...s, tick: s.until }, s.ball)

describe('a draw', () => {
  test('stands unless a winner is needed', () => {
    expect(ending(2, [1, 1], {}).phase).toBe('fulltime')
    expect(summary(ending(2, [1, 1], {})).result.winner).toBe(-1)
  })

  test('goes to two periods of extra time of a minute each, ends swapping', () => {
    let s = ending(2)
    expect(s.phase).toBe('halftime')
    s = resume(s)
    expect(s).toMatchObject({ period: 3, sides: [1, -1], restart: { kind: 'kickoff', team: 0 } })
    expect(rule({ ...s, phase: 'live', restart: null, played: minute - 2 }).phase).toBe('live')
    s = rule({ ...s, phase: 'live', restart: null, played: minute - 1 })
    expect(s.phase).toBe('halftime')
    expect(resume(s)).toMatchObject({ period: 4, sides: [-1, 1] })
  })

  test('the second is played even with one side ahead', () => {
    expect(ending(3, [2, 1]).phase).toBe('halftime')
  })

  test('extra time settles it if the scores differ at the end of it', () => {
    const s = ending(4, [2, 1])
    expect(s).toMatchObject({ phase: 'fulltime' })
    expect(s.shootout ?? null).toBe(null)
  })

  test('a winner in normal time plays no extra', () => {
    expect(ending(2, [1, 0]).phase).toBe('fulltime')
  })

  test('a one period match goes to extra time too', () => {
    const s = ending(1, [0, 0], { decider: true, halves: 1 })
    expect(resume(s).period).toBe(2)
  })

  test('goal minutes run on into extra time', () => {
    const s = { ...live({ decider: true }), period: 4, played: 30, ball: { u: 18.4, v: 0, h: 0.2, du: 9, dv: 0, dh: 0 } }
    const after = referee({ ...s, touches: [{ slot: 1, team: 0, kind: 'shot', tick: 1000 }] }, { u: 17.8, v: 0, h: 0.2 })
    expect(after.goals[0].minute).toBe(8)
  })
})

describe('shootout', () => {
  test.each([
    [[[], []], -1],
    [[[1, 1, 1], [0, 0, 0]], 0],
    [[[1, 1], [0, 0]], -1],
    [[[0, 0, 0], [1, 1, 1]], 1],
    [[[1, 1, 1, 1], [1, 1, 0, 0]], 0],
    [[[1, 0, 1, 0, 1], [1, 0, 1, 0, 0]], 0],
    [[[1, 1, 1, 1, 1], [1, 1, 1, 1, 1]], -1],
    [[[1, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1]], -1],
    [[[1, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 1]], 1],
    [[[1, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 0]], -1],
  ])('%j is won by %s', (taken, winner) => {
    expect(winnerOf(taken.map((t) => t.map(Boolean)))).toBe(winner)
  })

  const begun = (opts) => {
    let s = ending(4, [1, 1], { decider: true, ...opts })
    if (opts?.person !== undefined) s = assign(s, opts.person, 'ann')
    return s
  }
  const kickUp = (s) => resume(s)

  test('starts after a pause, with the first penalty to team 0', () => {
    const s = begun()
    expect(s).toMatchObject({ phase: 'shootout', shootout: { taken: [[], []] } })
    const kick = kickUp(s)
    expect(kick).toMatchObject({ phase: 'restart', restart: { kind: 'penalty', team: 0, shootout: true } })
    expect(kick.restart.u).toBeCloseTo(kick.sides[0] * (c.halfLength - c.spot))
    expect(takerSpot(kick)).toBeTruthy()
  })

  test('the others wait in the centre circle', () => {
    const s = kickUp(begun())
    for (const p of s.players) {
      if (p.slot === s.restart.taker || p.role === 'keeper') continue
      const [u, v] = keepOut(s, p.slot, 12, 6)
      expect(Math.hypot(u, v)).toBeLessThanOrEqual(c.circle + 1e-6)
    }
  })

  test('a person of the side takes first', () => {
    expect(kickUp(begun({ person: 2 })).restart.taker).toBe(2)
  })

  // Strike the open kick, so fast toward the goal attacked and so fast across,
  // and play it out.
  const struckAt = (s, along, dv, dh = 0) => {
    let k = { ...s, tick: s.restart.readyAt }
    const slot = k.restart.taker
    k = { ...k, touches: [{ slot, team: k.restart.team, kind: 'shot', tick: k.tick }] }
    k = { ...k, ball: { ...k.ball, du: k.sides[k.restart.team] * along, dv, dh } }
    k = referee(k, s.ball)
    for (let i = 0; i < ticks(4) && k.phase === 'live'; i++) k = step(k)
    return k
  }
  const tally = (s) => s.shootout.taken.map((t) => t.map(Number).join(''))

  test('a ball in the goal counts, apart from the match score', () => {
    const s = struckAt(kickUp(begun()), 22, 5.5)
    expect(s.phase).toBe('shootout')
    expect(tally(s)).toEqual(['1', ''])
    expect(s.score).toEqual([1, 1])
    expect(s.events.map((e) => e.kind)).toContain('goal')
  })

  test.each([['wide', 20, 14], ['too weak to reach', 3, 0]])('one %s is a miss', (_, du, dv) => {
    expect(tally(struckAt(kickUp(begun()), du, dv))).toEqual(['0', ''])
  })

  test('one the keeper gets hands to is a miss, and there is no rebound', () => {
    let saved = 0
    for (let seed = 1; seed <= 40; seed++) {
      const s = struckAt({ ...kickUp(begun()), seed }, 15, (seed % 5) - 2)
      if (!s.events.some((e) => e.kind === 'save' || e.kind === 'catch')) continue
      saved++
      expect(tally(s)).toEqual(['0', ''])
    }
    expect(saved).toBeGreaterThan(3)
  })

  test('the next kick is the other side’s, at the goal they attack', () => {
    const s = kickUp(struckAt(kickUp(begun()), 22, 5.5))
    expect(s.restart).toMatchObject({ kind: 'penalty', team: 1, shootout: true })
    expect(s.restart.u).toBeCloseTo(s.sides[1] * (c.halfLength - c.spot))
  })

  test('takers go round before anyone takes twice', () => {
    let s = kickUp(begun())
    const takers = []
    for (let i = 0; i < 6; i++) {
      takers.push(s.restart.taker)
      s = kickUp(struckAt(s, 20, 30))
    }
    expect(takers).toEqual([1, 4, 2, 5, 1, 4])
  })

  test('nobody else may kick or tackle while it is taken', () => {
    let s = assign(kickUp(begun()), 4, 'bo')
    s = { ...s, phase: 'live', restart: null }
    for (const kind of ['tackle', 'slide'])
      expect(act(s, 4, { kind, fu: 1, fv: 0, power: 0, n: 1, at: s.tick }).ok).toBe(false)
  })

  test('a shootout kick lost to a server restart is taken again', () => {
    const s = kickUp(begun())
    const dropped = { ...s, restart: { ...s.restart, kind: 'drop', shootout: undefined } }
    expect(rule(dropped).restart).toMatchObject({ kind: 'penalty', shootout: true })
  })

  test('decided, it ends with the winner named', () => {
    let s = kickUp(begun())
    s = { ...s, shootout: { ...s.shootout, taken: [[true, true, true], [false, false]] } }
    s = { ...s, restart: { ...s.restart, team: 1 } }
    s = struckAt(s, 20, 30)
    s = resume(s)
    expect(s.phase).toBe('fulltime')
    expect(summary(s)).toMatchObject({ phase: 'done', shootout: [3, 0], result: { winner: 0, shootout: [3, 0] } })
  })

  test('the tally travels in the frame, and a frame without one still reads', () => {
    const s = struckAt(kickUp(begun()), 22, 5.5)
    const read = unpackFrame(JSON.parse(JSON.stringify(packFrame(s, 1))))
    expect(read.shootout).toEqual({ taken: [[true], []] })
    expect(unpackFrame(packFrame(live(), 2))).not.toHaveProperty('shootout')
  })

  test.each([[1, 3, 0], [2, 3, 1], [3, 3, 2], [4, 5, 1], [5, 2, 1]])(
    'a drawn CPU match ends with a winner (seed %s, %s a side, level %s)', (seed, format, level) => {
      let s = start(createMatch({ seed, format, level, minutes: 1, decider: true, tick: 1 }))
      // Straight to the end of extra time, level.
      for (let i = 0; i < ticks(5); i++) s = step(s)
      const side = s.players.length / 2
      s = { ...s, period: 4, sides: [-1, 1], phase: 'live', restart: null, taken: null, played: minute - 1, score: [0, 0], goals: [] }
      expect(side).toBe(format)
      for (let i = 0; i < ticks(400) && s.phase !== 'fulltime'; i++) s = step(s)
      if (s.score[0] !== s.score[1]) return
      expect(s.phase).toBe('fulltime')
      expect(winnerOf(s.shootout.taken)).toBeGreaterThanOrEqual(0)
      expect(Object.values(s.ball).every(Number.isFinite)).toBe(true)
    })

  test('a goal with the last kick of extra time is played out before the whistle', () => {
    const s = { ...live({ decider: true }), period: 4, sides: [-1, 1], score: [1, 1], played: TIMES.extraTime - 1 }
    const shot = { ...s, touches: [{ slot: 4, team: 1, kind: 'shot', tick: s.tick }] }
    const flying = referee({ ...shot, ball: { u: 12, v: 0, h: 0.2, du: 15, dv: 0, dh: 0 } }, shot.ball)
    expect(flying.phase).toBe('live')
  })
})
