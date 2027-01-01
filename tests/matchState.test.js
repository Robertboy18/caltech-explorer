import { expect, test } from 'vitest'
import { assign, cloneMatch, createMatch, formation, freeSlot, slotOf, spotOf, summary, vacate } from '../src/match/state.js'
import { addTouch, draw, emit, mayKick, release, setOwner, setPlayer } from '../src/match/edit.js'
import { TIMES, V } from '../src/match/config.js'
import { court } from '../src/match/court.js'
import { ballRadius } from '../src/gameplay/soccer.js'

const frozen = (o) => {
  if (o && typeof o === 'object') Object.values(o).forEach(frozen)
  return Object.freeze(o)
}
const make = (opts) => frozen(createMatch(opts))

test('a new match waits in the lobby with everyone in their own half', () => {
  const s = make({ id: 'm1', seed: 9 })
  expect(s).toMatchObject({
    v: V, id: 'm1', tick: 0, seed: 9, pitch: 0, format: 3, level: 0,
    opts: { minutes: 3, offside: false, decider: false, walls: false, halves: 2 },
    phase: 'lobby', until: 0, period: 1, played: 0, added: 0, sides: [1, -1], score: [0, 0], goals: [],
    ball: { u: 0, v: 0, h: ballRadius, du: 0, dv: 0, dh: 0 },
    owner: -1, ownedAt: 0, hands: false, contest: null, rush: null, epoch: 0, touches: [],
    restart: null, taken: null, offside: [], advantage: null, events: [], ack: {}, nak: {},
  })
  expect(s.players).toHaveLength(6)
  expect(s.players.map((p) => [p.slot, p.team, p.role])).toEqual([
    [0, 0, 'keeper'], [1, 0, 'field'], [2, 0, 'field'], [3, 1, 'keeper'], [4, 1, 'field'], [5, 1, 'field'],
  ])
  expect(s.players[1]).toMatchObject({
    human: null, reserved: null, du: 0, dv: 0, fu: 1, fv: 0, cool: 0, tackleCool: 0, stun: 0, noClaim: 0, noKick: 0,
    lunge: null, dive: null, buffered: null, callUntil: 0, yellow: 0, offUntil: 0, think: null,
  })
  expect(JSON.parse(JSON.stringify(s))).toEqual(s)
})

test('every format lines up legally for a kickoff', () => {
  for (const format of [2, 3, 5, 'full']) {
    const s = make({ format })
    const c = court(0, format)
    expect(s.players).toHaveLength(c.side * 2)
    for (const p of s.players) {
      const dir = s.sides[p.team]
      expect(p.u * dir).toBeLessThan(0)
      expect(Math.abs(p.u)).toBeLessThan(c.halfLength)
      expect(Math.abs(p.v)).toBeLessThan(c.halfWidth)
      expect(Math.hypot(p.u, p.v)).toBeGreaterThan(c.circle)
      expect(p.fu).toBe(dir)
      expect(spotOf(s, p.slot)).toEqual({ u: p.u, v: p.v, fu: p.fu, fv: p.fv })
      if (p.role === 'keeper') expect(Math.abs(p.u)).toBeCloseTo(c.halfLength - 1)
      for (const q of s.players) if (q !== p) expect(Math.hypot(p.u - q.u, p.v - q.v)).toBeGreaterThan(1)
    }
    expect(formation(c, -1).map((q) => q.u)).toEqual(formation(c, 1).map((q) => -q.u))
  }
})

test('offside is on from 5 a side and never at 2, and bad options are refused', () => {
  expect(createMatch({ format: 5 }).opts.offside).toBe(true)
  expect(createMatch({ format: 5, offside: false }).opts.offside).toBe(false)
  expect(createMatch({ format: 3, offside: true }).opts.offside).toBe(true)
  expect(createMatch({ format: 2, offside: true }).opts.offside).toBe(false)
  for (const bad of [{ format: 4 }, { pitch: 2 }, { level: 3 }, { minutes: 0 }, { minutes: 11 }, { minutes: 2.5 }, { tick: -1 }, { seed: NaN }])
    expect(() => createMatch(bad), JSON.stringify(bad)).toThrow()
})

test('a copy of a match shares nothing with it', () => {
  const s = make()
  const copy = cloneMatch(s)
  expect(copy).toEqual(s)
  expect(copy.players[0]).not.toBe(s.players[0])
  copy.players[0].u = 3
  copy.ball.u = 3
  expect(s.ball.u).toBe(0)
})

test('a person takes a free outfield slot, and only one', () => {
  const s = make()
  expect(freeSlot(s, 0)).toBe(1)
  expect(freeSlot(s, 1)).toBe(4)
  const one = assign(s, 1, 'ada')
  expect(one.players[1].human).toBe('ada')
  expect(slotOf(one, 'ada')).toBe(1)
  expect(slotOf(one, 'bea')).toBe(-1)
  // No team asked for: the one with fewer people.
  expect(freeSlot(one, -1)).toBe(4)
  const moved = assign(frozen(one), 4, 'ada')
  expect(moved.players[1].human).toBe(null)
  expect(moved.players[4].human).toBe('ada')
  // Keepers, taken slots and unknown slots are left alone.
  for (const [slot, id] of [[0, 'bea'], [1, 'bea'], [9, 'bea'], [2, ''], [2, null]])
    expect(assign(frozen(one), slot, id)).toBe(one)
  expect(assign(frozen(one), 1, 'ada')).toBe(one)
  const full = [1, 2, 4, 5].reduce((m, slot, i) => assign(m, slot, 'p' + i), s)
  expect(freeSlot(full, -1)).toBe(-1)
  expect(freeSlot(full, 0)).toBe(-1)
})

test('a dropped person keeps their slot for a minute', () => {
  const s = frozen(assign(make(), 1, 'ada'))
  const gone = frozen(vacate(s, 1, { reserve: true }))
  expect(gone.players[1]).toMatchObject({ human: null, reserved: { id: 'ada', until: TIMES.reserve } })
  expect(freeSlot(gone, 0)).toBe(2)
  expect(slotOf(gone, 'ada')).toBe(1)
  expect(assign(gone, 1, 'bea')).toBe(gone)
  expect(assign(gone, 1, 'ada').players[1]).toMatchObject({ human: 'ada', reserved: null })
  const later = frozen({ ...gone, tick: TIMES.reserve })
  expect(freeSlot(later, 0)).toBe(1)
  expect(slotOf(later, 'ada')).toBe(-1)
  expect(assign(later, 1, 'bea').players[1]).toMatchObject({ human: 'bea', reserved: null })
  // Leaving on purpose frees it at once, and also drops a reservation.
  expect(vacate(s, 1).players[1]).toMatchObject({ human: null, reserved: null })
  expect(vacate(gone, 1).players[1].reserved).toBe(null)
  expect(vacate(s, 2)).toBe(s)
  expect(vacate(s, 9)).toBe(s)
})

test('the summary lists people, score and result', () => {
  const s = frozen(assign(make({ id: 'm2' }), 4, 'ada'))
  expect(summary(s)).toEqual({
    v: V, id: 'm2', phase: 'lobby', pitch: 0, format: 3, level: 0,
    opts: s.opts, score: [0, 0], period: 1, roster: [{ slot: 4, team: 1, id: 'ada' }], result: null,
  })
  expect(summary({ ...s, phase: 'goal' }).phase).toBe('playing')
  const goals = [{ team: 1, slot: 4, own: false, minute: 2 }]
  const done = summary(frozen({ ...s, phase: 'fulltime', score: [0, 1], goals }))
  expect(done.phase).toBe('done')
  expect(done.result).toEqual({ score: [0, 1], winner: 1, goals })
  expect(summary({ ...s, phase: 'fulltime' }).result.winner).toBe(-1)
})

test('changing a player leaves the rest shared and the input as it was', () => {
  const s = make()
  const moved = setPlayer(s, 2, { u: 1 })
  expect(moved.players[2].u).toBe(1)
  expect(moved.players[1]).toBe(s.players[1])
  expect(s.players[2].u).not.toBe(1)
})

test('possession changes and releases move the epoch on', () => {
  const s = frozen({ ...make(), tick: 50, contest: { slot: 4, since: 40 } })
  const got = frozen(setOwner(s, 1, 'trap'))
  expect(got).toMatchObject({ owner: 1, ownedAt: 50, hands: false, epoch: 1, contest: null })
  expect(got.touches).toEqual([{ slot: 1, team: 0, kind: 'trap', tick: 50 }])
  expect(setOwner(got, 1, 'trap')).toBe(got)
  expect(setOwner(got, 3, 'catch', true)).toMatchObject({ owner: 3, hands: true, epoch: 2 })
  expect(release(setOwner(got, 3, 'catch', true))).toMatchObject({ owner: -1, hands: false, epoch: 3, contest: null })
  // A kick at a loose ball also counts, so a second claim on it is refused.
  expect(release(s).epoch).toBe(1)
})

test('the last three touches and twelve events are kept, newest last', () => {
  let s = make()
  for (const slot of [1, 2, 4, 5]) s = frozen(addTouch(s, slot, 'pass'))
  expect(s.touches.map((t) => t.slot)).toEqual([2, 4, 5])
  for (let i = 0; i < 15; i++) s = frozen(emit(s, 'bounce'))
  expect(s.events.map((e) => e.n)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])
  const goal = emit(s, 'goal', { slot: 4, team: 1, u: -18, v: 1, power: 0.5 }).events.at(-1)
  expect(goal).toEqual({ n: 16, kind: 'goal', slot: 4, team: 1, u: -18, v: 1, power: 0.5 })
  expect(s.events.at(-1)).toEqual({ n: 15, kind: 'bounce', slot: -1, team: -1, u: 0, v: 0, power: 0 })
})

test('random draws move the seed and repeat', () => {
  const s = make({ seed: 3 })
  const [value, after] = draw(s)
  expect(value).toBeGreaterThanOrEqual(0)
  expect(after.seed).not.toBe(s.seed)
  expect(draw(s)).toEqual([value, after])
})

test('only live play, or a ready taker, may kick', () => {
  const s = frozen({ ...make(), phase: 'live', tick: 100 })
  expect(mayKick(s, 1)).toBe(true)
  expect(mayKick(s, 9)).toBe(false)
  expect(mayKick({ ...s, phase: 'goal' }, 1)).toBe(false)
  expect(mayKick(setPlayer(s, 1, { stun: 101 }), 1)).toBe(false)
  expect(mayKick(setPlayer(s, 1, { offUntil: 101 }), 1)).toBe(false)
  expect(mayKick(setPlayer(s, 1, { cool: 101 }), 1)).toBe(false)
  expect(mayKick(setPlayer(s, 1, { cool: 100 }), 1)).toBe(true)
  const restart = { ...s, phase: 'restart', restart: { taker: 1, readyAt: 100 } }
  expect(mayKick(restart, 1)).toBe(true)
  expect(mayKick(restart, 2)).toBe(false)
  expect(mayKick({ ...restart, tick: 99 }, 1)).toBe(false)
})
