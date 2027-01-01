// The laws of the ball, one case per row of the rules table.
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { referee, start } from '../src/match/referee.js'
import { runRestart, setRestart, takerSpot } from '../src/match/restarts.js'
import { createMatch, summary } from '../src/match/state.js'
import { addTouch, setOwner, setPlayer } from '../src/match/edit.js'
import { TIMES, ticks } from '../src/match/config.js'
import { court } from '../src/match/court.js'
import { stepBall } from '../src/match/ball.js'
import { launch } from '../src/match/kicks.js'
import { ballRadius } from '../src/gameplay/soccer.js'

// The real kick is tested elsewhere; here it is a plain 8 m/s along the aim.
vi.mock('../src/match/kicks.js', async () => {
  const { addTouch, release } = await import('../src/match/edit.js')
  const launch = vi.fn((s, slot, action) => {
    const struck = addTouch(release(s), slot, 'pass')
    return { ...struck, ball: { ...struck.ball, du: action.fu * 8, dv: action.fv * 8 } }
  })
  return { launch, kickFor: vi.fn(), fireBuffered: (s) => s }
})
beforeEach(() => { launch.mockClear() })
const c = court(0, 3), L = c.halfLength, W = c.halfWidth
const minute = ticks(60)
const frozen = (o) => {
  if (o && typeof o === 'object') Object.values(o).forEach(frozen)
  return Object.freeze(o)
}
const playing = (opts) => ({ ...createMatch(opts), phase: 'live', tick: 1000, played: 100 })
const touched = (s, ...slots) => slots.reduce((m, slot) => addTouch(m, slot, 'pass'), s)
const at = (s, patch) => ({ ...s.ball, du: 0, dv: 0, dh: 0, ...patch })

// Rule on a ball that went from one place to another this tick.
const move = (s, from, to) => referee(frozen({ ...s, ball: at(s, to) }), frozen(at(s, from)))
// Rule on a tick in which the ball did not move.
const rule = (s) => referee(frozen(s), s.ball)
// Into the goal at one end (+1 is the one team 0 attacks).
const shootIn = (s, end = 1) => move(s, { u: end * (L - 0.2) }, { u: end * (L + 0.4) })
const take = (s) =>
  rule(addTouch({ ...s, tick: s.restart.readyAt }, s.restart.taker, 'pass'))
const later = (s, n) => ({ ...s, tick: s.tick + n })

describe('kickoff', () => {
  test('the countdown leads to a kickoff by team 0 with all in their own half', () => {
    const lobby = frozen({ ...createMatch(), tick: 10 })
    const counting = start(lobby)
    expect(counting).toMatchObject({ phase: 'countdown', until: 10 + TIMES.countdown, epoch: 1 })
    expect(start(frozen(counting))).toBe(counting)
    expect(rule({ ...counting, tick: counting.until - 1 }).phase).toBe('countdown')
    const s = rule({ ...counting, tick: counting.until })
    expect(s).toMatchObject({ phase: 'restart', until: 0, restart: { kind: 'kickoff', team: 0, u: 0, v: 0 } })
    expect(s.events.at(-1)).toMatchObject({ kind: 'kickoff', team: 0, slot: s.restart.taker })
    for (const p of s.players) {
      if (p.slot === s.restart.taker) continue
      expect(p.u * s.sides[p.team]).toBeLessThanOrEqual(0)
      if (p.team === 1) expect(Math.hypot(p.u, p.v)).toBeGreaterThanOrEqual(c.circle)
    }
  })

  test('the lobby and full time are left alone', () => {
    const lobby = frozen(createMatch())
    expect(referee(lobby, lobby.ball)).toBe(lobby)
    const done = frozen({ ...playing(), phase: 'fulltime' })
    expect(referee(done, done.ball)).toBe(done)
    const mid = frozen(playing())
    expect(start(mid)).toBe(mid)
  })

  test('play starts when the taker strikes it, and only then', () => {
    const open = setRestart(frozen(playing()), { kind: 'kickoff', team: 0, u: 0, v: 0 })
    const waiting = rule(later(open, 5))
    expect(waiting.phase).toBe('restart')
    const other = open.restart.taker === 1 ? 2 : 1
    expect(rule(addTouch({ ...open, tick: open.restart.readyAt }, other, 'pass')).phase).toBe('restart')
    const s = take(open)
    expect(s).toMatchObject({
      phase: 'live', restart: null,
      taken: { kind: 'kickoff', team: 0, slot: open.restart.taker, indirect: false },
    })
  })

  test('the opening kickoff does not run the clock, a later one does', () => {
    const open = setRestart(frozen({ ...playing(), played: 0 }), { kind: 'kickoff', team: 0, u: 0, v: 0 })
    expect(rule(later(open, 1)).played).toBe(0)
    expect(rule({ ...later(open, 1), played: 50 }).played).toBe(51)
  })
})

describe('in and out', () => {
  test('only the whole ball over a line is out', () => {
    const s = touched(playing(), 1)
    expect(move(s, { v: W - 0.1 }, { v: W + ballRadius - 0.01 }).phase).toBe('live')
    expect(move(s, { u: L - 0.1, v: 8 }, { u: L + ballRadius - 0.01, v: 8 }).phase).toBe('live')
    expect(move(s, { v: W - 0.1 }, { v: W + ballRadius + 0.01 }).phase).toBe('restart')
  })

  test('a throw-in goes against the last to touch, where it left', () => {
    const s = move(touched(playing(), 1), { u: 4, v: -(W - 0.03) }, { u: 5, v: -(W + 0.37) })
    expect(s.restart).toMatchObject({ kind: 'throwin', team: 1, v: -W, indirect: false })
    expect(s.restart.u).toBeCloseTo(4.5)
    expect(s.ball).toEqual({ u: s.restart.u, v: -W, h: ballRadius, du: 0, dv: 0, dh: 0 })
    expect(s.events.at(-1)).toMatchObject({ kind: 'throwin', team: 1 })
    expect(s.players[s.restart.taker].team).toBe(1)
    const spot = takerSpot(s)
    expect(spot.v).toBeLessThan(-W)
    expect([spot.fu, spot.fv]).toEqual([0, 1])
  })

  test('a dribbler taking it over the line is the last to touch', () => {
    const s = setOwner(touched(playing(), 1), 4, 'steal')
    expect(move(s, { v: W }, { v: W + 0.3 }).restart).toMatchObject({ kind: 'throwin', team: 0 })
  })

  test('a corner when the defenders touched it last', () => {
    const s = move(touched(playing(), 4), { u: L, v: -6 }, { u: L + 0.4, v: -6 })
    expect(s.restart).toMatchObject({ kind: 'corner', team: 0, u: L - ballRadius, v: -(W - ballRadius) })
    expect(s.players[s.restart.taker]).toMatchObject({ team: 0, role: 'field' })
  })

  test('a goal kick when the attackers touched it last, taken by the keeper', () => {
    const near = setPlayer(setPlayer(touched(playing(), 1), 1, { u: L - 2, v: 1 }), 2, { u: L - 5, v: -3 })
    const s = move(near, { u: L, v: 5 }, { u: L + 0.4, v: 5 })
    expect(s.restart).toMatchObject({ kind: 'goalkick', team: 1, taker: 3, u: L - c.boxDepth / 3, v: 0 })
    expect(takerSpot(s).u).toBeGreaterThan(s.restart.u)
    expect(takerSpot(s).fu).toBe(-1)
  })

  test('when both lines are crossed the earlier one counts', () => {
    const s = touched(playing(), 1)
    expect(move(s, { u: L - 0.1, v: W - 0.2 }, { u: L + 0.6, v: W + 0.25 }).restart.kind).toBe('goalkick')
    expect(move(s, { u: L - 0.2, v: W - 0.1 }, { u: L + 0.25, v: W + 0.6 }).restart.kind).toBe('throwin')
  })

  test('a ball found outside is still ruled out, and is never a goal', () => {
    const s = touched(playing(), 4)
    expect(move(s, { u: L + 1 }, { u: L + 1.1 }).restart.kind).toBe('corner')
    expect(move(s, { u: L + 1 }, { u: L + 1.1 }).score).toEqual([0, 0])
  })
})

describe('goal', () => {
  test('the whole ball between the posts and under the bar scores', () => {
    const s = shootIn(addTouch(playing(), 1, 'shot'))
    expect(s).toMatchObject({
      phase: 'goal', until: 1000 + TIMES.celebration, score: [1, 0], added: TIMES.celebration, epoch: 1,
      goals: [{ team: 0, slot: 1, own: false, minute: 1 }], owner: -1,
    })
    expect(s.events.at(-1)).toMatchObject({ kind: 'goal', team: 0, slot: 1 })
    expect(shootIn(addTouch(playing(), 4, 'shot'), -1).score).toEqual([0, 1])
  })

  test('over the bar or outside the post does not', () => {
    const s = touched(playing(), 1)
    expect(move(s, { u: L, h: 3 }, { u: L + 0.4, h: 3 }).score).toEqual([0, 0])
    expect(move(s, { u: L, v: 3 }, { u: L + 0.4, v: 3 }).score).toEqual([0, 0])
  })

  test('the place it crossed the line decides, not where it ended up', () => {
    const s = touched(playing(), 1)
    expect(move(s, { u: L, v: 2.2 }, { u: L + 0.5, v: 2.5 }).score).toEqual([1, 0])
    expect(move(s, { u: L, v: 2.6 }, { u: L + 0.5, v: 2.3 }).score).toEqual([0, 0])
  })

  test('an own goal counts for the other side and is labelled', () => {
    expect(shootIn(touched(playing(), 4)).goals).toEqual([{ team: 0, slot: 4, own: true, minute: 1 }])
  })

  test('a shot turned in by a save or a block stays the shooter\'s goal', () => {
    for (const kind of ['save', 'block']) {
      const s = addTouch(addTouch(playing(), 1, 'shot'), 3, kind)
      expect(shootIn(s).goals[0]).toMatchObject({ team: 0, slot: 1, own: false })
    }
    const pass = addTouch(addTouch(playing(), 1, 'pass'), 4, 'block')
    expect(shootIn(pass).goals[0]).toMatchObject({ slot: 4, own: true })
  })

  test('the minute counts on through the second half', () => {
    const s = { ...touched(playing(), 1), period: 2, played: minute + 10 }
    expect(shootIn(s, 1).goals[0].minute).toBe(5)
  })

  test('the celebration lasts three seconds, then the side that conceded kicks off', () => {
    const goal = shootIn(touched(playing(), 1))
    expect(rule({ ...goal, tick: goal.until - 1 }).phase).toBe('goal')
    const s = rule({ ...goal, tick: goal.until })
    expect(s.restart).toMatchObject({ kind: 'kickoff', team: 1, u: 0, v: 0 })
    expect(s.players[1].u).toBeLessThan(0)
  })
})

describe('direct goals', () => {
  // Team 0's slot 1 has just taken the restart and nobody else has touched it.
  const struck = (kind, indirect = false, opts) =>
    ({ ...touched(playing(opts), 1), taken: { kind, team: 0, slot: 1, indirect } })

  test.each(['kickoff', 'corner', 'goalkick', 'freekick', 'penalty'])('%s may score', (kind) => {
    expect(shootIn(struck(kind)).score).toEqual([1, 0])
  })

  test.each([['throwin', false], ['freekick', true], ['drop', false]])(
    '%s (indirect %s) into their goal is a goal kick', (kind, indirect) => {
      const s = shootIn(struck(kind, indirect))
      expect(s.score).toEqual([0, 0])
      expect(s.restart).toMatchObject({ kind: 'goalkick', team: 1 })
    })

  test.each(['kickoff', 'throwin', 'corner', 'goalkick', 'freekick', 'penalty', 'drop'])(
    '%s into your own goal is a corner to them', (kind) => {
      const s = shootIn(struck(kind), -1)
      expect(s.score).toEqual([0, 0])
      expect(s.restart).toMatchObject({ kind: 'corner', team: 1, u: -(L - ballRadius) })
    })

  test('once another player touches it, any goal counts', () => {
    const s = addTouch(struck('throwin'), 3, 'save')
    expect(rule(s).taken).toBe(null)
    expect(shootIn(s).score).toEqual([1, 0])
  })
})

describe('double touch', () => {
  test('the taker playing it again first gives an indirect free kick', () => {
    const s = touched({ ...playing(), taken: { kind: 'corner', team: 0, slot: 1, indirect: false } }, 1, 1)
    const after = rule({ ...s, ball: at(s, { u: 3, v: 2 }) })
    expect(after.restart).toMatchObject({ kind: 'freekick', team: 1, u: 3, v: 2, indirect: true })
    expect(after.taken).toBe(null)
  })

  test('near their goal line the free kick is moved out', () => {
    const s = touched({ ...playing(), taken: { kind: 'throwin', team: 1, slot: 4, indirect: false } }, 4, 4)
    const after = rule({ ...s, ball: at(s, { u: L - 0.5, v: 1 }) })
    expect(after.restart).toMatchObject({ team: 0, u: L - c.boxDepth / 3, v: 1 })
  })

  test('not when someone else touched it in between', () => {
    const s = touched({ ...playing(), taken: { kind: 'corner', team: 0, slot: 1, indirect: false } }, 1, 2)
    const after = rule(s)
    expect(after).toMatchObject({ phase: 'live', taken: null })
    expect(rule(touched(after, 1)).phase).toBe('live')
  })

  test('a taker who also touched it last before the whistle is not caught', () => {
    const open = setRestart(frozen(touched(playing(), 1)), { kind: 'drop', team: 0, u: 0, v: 0 })
    expect(open.touches).toEqual([])
    const s = take({ ...open, restart: { ...open.restart, taker: 1 } })
    expect(rule(later(s, 1)).phase).toBe('live')
  })
})

describe('time', () => {
  const end = (opts) => opts.minutes * minute
  const last = (s) => ({ ...s, played: end(s.opts) - 1 })
  const one = () => playing({ minutes: 1 })

  test('the clock runs in play, restarts and celebrations', () => {
    expect(rule(one()).played).toBe(101)
    expect(rule({ ...shootIn(touched(one(), 1)), tick: 1001 }).played).toBe(102)
  })

  test('half time comes after the minutes and the added time', () => {
    const s = { ...last(one()), added: 30 }
    expect(rule(s).phase).toBe('live')
    const half = rule({ ...s, played: end(s.opts) + 29 })
    expect(half).toMatchObject({ phase: 'halftime', until: 1000 + TIMES.halftime, epoch: 1, restart: null })
    expect(half.events.at(-1).kind).toBe('halftime')
  })

  test('the second half swaps ends and team 1 kicks off', () => {
    // People are stood on their places; CPUs walk there (cpu.js).
    const people = (s) => ({ ...s, players: s.players.map((p) => ({ ...p, human: 'h' + p.slot })) })
    const half = rule(touched(people(last(one())), 1))
    expect(rule({ ...half, tick: half.until - 1 }).phase).toBe('halftime')
    const s = rule({ ...half, tick: half.until })
    expect(s).toMatchObject({ period: 2, sides: [-1, 1], played: 0, added: 0, restart: { kind: 'kickoff', team: 1 } })
    for (const p of s.players) if (p.slot !== s.restart.taker) expect(p.u * s.sides[p.team]).toBeLessThan(0)
    expect(s.players[0].u).toBeGreaterThan(0)
  })

  test('full time ends the second half with a result', () => {
    const s = rule({ ...last(one()), period: 2, score: [2, 1] })
    expect(s).toMatchObject({ phase: 'fulltime', until: 1000 + TIMES.fulltime, restart: null })
    expect(s.events.at(-1).kind).toBe('fulltime')
    expect(summary(s).result).toMatchObject({ score: [2, 1], winner: 0 })
  })

  test('a one period match goes straight to full time', () => {
    const s = last(one())
    expect(rule({ ...s, opts: { ...s.opts, halves: 1 } }).phase).toBe('fulltime')
  })

  const shot = (du, dv = 0, team = 1) => {
    const s = addTouch(last(one()), team, 'shot')
    return { ...s, ball: at(s, { u: 10, du, dv }) }
  }

  test('not while a shot is on its way to goal, for ten seconds at most', () => {
    expect(rule(shot(20)).phase).toBe('live')
    expect(rule({ ...shot(20), played: end(one().opts) + TIMES.endCap }).phase).toBe('halftime')
  })

  test('not while the ball is part way over the line', () => {
    const s = shot(3)
    expect(rule({ ...s, ball: at(s, { u: L + 0.1, du: 3 }) }).phase).toBe('live')
  })

  test('a shot wide, backwards or spent does not hold the whistle', () => {
    for (const s of [shot(20, 20), shot(-20), shot(0.2), shot(20, 0, 4)]) expect(rule(s).phase).toBe('halftime')
  })

  test('a goal with the last kick counts, and then no kickoff', () => {
    const goal = shootIn(addTouch(last(one()), 1, 'shot'))
    expect(goal).toMatchObject({ phase: 'goal', score: [1, 0] })
    const s = rule({ ...goal, tick: goal.until, played: end(goal.opts) + goal.added })
    expect(s.phase).toBe('halftime')
  })

  test('a pending penalty is taken, a pending corner is not', () => {
    const at90 = (kind) => ({ ...setRestart(frozen(one()), { kind, team: 0, u: 11, v: 0 }), played: end(one().opts) })
    expect(rule(at90('penalty')).phase).toBe('restart')
    expect(rule(at90('corner')).phase).toBe('halftime')
  })
})

describe('dropped ball', () => {
  const idle = () => ({ ...touched(playing(), 4), tick: 1000 + TIMES.dropped })
  const loose = (s) => ({ ...s, ball: at(s, { u: 3, v: 2 }) })

  test('left alone for eight seconds it goes to the last to touch it', () => {
    const s = loose(idle())
    expect(rule({ ...s, tick: s.tick - 1 }).phase).toBe('live')
    expect(rule(s).restart).toMatchObject({ kind: 'drop', team: 1, u: 3, v: 2 })
  })

  test('never while somebody has it, nor just after they lose it', () => {
    const held = { ...setOwner(touched(playing(), 4), 4, 'trap'), tick: 1000 + 2 * TIMES.dropped }
    const s = rule(held)
    expect(s.phase).toBe('live')
    expect(rule(later({ ...s, owner: -1 }, 5)).phase).toBe('live')
  })

  test('a ball that is not a number is dropped where it last was', () => {
    const s = touched(playing(), 1)
    const after = move(s, { u: 2, v: 1 }, { u: NaN })
    expect(after.restart).toMatchObject({ kind: 'drop', team: 0, u: 2, v: 1 })
    expect(Object.values(after.ball).every(Number.isFinite)).toBe(true)
    expect(move(s, { u: NaN }, { dh: Infinity }).restart).toMatchObject({ u: 0, v: 0 })
  })
})

describe('arena walls', () => {
  const walled = () => playing({ walls: true })

  test('nothing is ever thrown in or cornered', () => {
    const s = touched(walled(), 4)
    for (const to of [{ v: W + 1 }, { u: L + 1, v: 6 }, { u: L + 1, h: 4 }])
      expect(move(s, {}, to).phase).toBe('live')
  })

  test('goals still count', () => {
    expect(shootIn(touched(walled(), 1)).score).toEqual([1, 0])
  })

  test('a carried ball stops at the walls', () => {
    const s = setOwner(walled(), 1, 'trap')
    expect(move(s, { v: W - 0.3 }, { v: W + 0.4 }).ball.v).toBeCloseTo(W - ballRadius)
    expect(move(s, { u: L - 0.3, v: 8 }, { u: L + 0.4, v: 8 }).ball.u).toBeCloseTo(L - ballRadius)
    expect(shootIn(s).score).toEqual([1, 0])
  })

  test('a restart into your own goal gives them a free kick, not a corner', () => {
    const s = { ...touched(walled(), 1), taken: { kind: 'kickoff', team: 0, slot: 1, indirect: false } }
    const after = shootIn(s, -1)
    expect(after.score).toEqual([0, 0])
    expect(after.restart).toMatchObject({ kind: 'freekick', team: 1, u: -(L - c.boxDepth), v: 0, indirect: true })
  })
})

test('left to take its own restarts a match runs both halves to full time', () => {
  for (const walls of [false, true]) {
    let s = start(createMatch({ minutes: 1, walls, seed: 4 }))
    const seen = new Set()
    for (let i = 0; i < 10 * minute && s.phase !== 'fulltime'; i++) {
      s = { ...s, tick: s.tick + 1 }
      const before = s.ball
      // Now and then somebody hoofs it, toward each line in turn.
      if (s.phase === 'live' && s.tick % 100 === 0) {
        const [du, dv] = [[3, 25], [25, 9], [-25, -9], [-3, -25], [25, 0]][(s.tick / 100) % 5]
        s = { ...s, ball: { ...s.ball, du, dv, dh: 2 } }
      }
      if (s.owner < 0 && (s.phase === 'live' || s.phase === 'goal')) s = { ...s, ball: stepBall(s.ball, c, walls).ball }
      s = referee(runRestart(s), before)
      seen.add(s.restart?.kind ?? s.phase)
    }
    expect(s).toMatchObject({ phase: 'fulltime', period: 2, sides: [-1, 1] })
    expect(seen).toContain('halftime')
    expect(seen.has('throwin') || seen.has('corner')).toBe(!walls)
    expect(JSON.parse(JSON.stringify(s))).toEqual(s)
  }
})
