// Restart setup, keep-out, the automatic take and who takes it.
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { referee } from '../src/match/referee.js'
import { keepOut, runRestart, setRestart, takerSpot } from '../src/match/restarts.js'
import { assign, createMatch, vacate } from '../src/match/state.js'
import { setPlayer } from '../src/match/edit.js'
import { TIMES } from '../src/match/config.js'
import { court, inBox } from '../src/match/court.js'
import { launch } from '../src/match/kicks.js'
import { ballRadius } from '../src/gameplay/soccer.js'

// Another module owns the real kick; here a strike is a plain 8 m/s along the aim.
vi.mock('../src/match/kicks.js', async () => {
  const { addTouch, release } = await import('../src/match/edit.js')
  const launch = vi.fn((s, slot, action) => {
    const struck = addTouch(release(s), slot, 'pass')
    return { ...struck, ball: { ...struck.ball, du: action.fu * 8, dv: action.fv * 8 } }
  })
  return { launch, kickFor: vi.fn(), fireBuffered: (s) => s }
})
beforeEach(() => { launch.mockClear() })

const c = court(0, 3)
const L = c.halfLength, W = c.halfWidth

const frozen = (o) => {
  if (o && typeof o === 'object') Object.values(o).forEach(frozen)
  return Object.freeze(o)
}
const playing = (opts) => ({ ...createMatch(opts), phase: 'live', tick: 1000, played: 100 })
/** Rule on a tick in which the ball did not move. */
const rule = (s) => referee(frozen(s), s.ball)

describe('restart setup and keep-out', () => {
  const open = (over, opts = {}) =>
    setRestart(frozen(playing(opts)), { kind: 'freekick', team: 0, u: 0, v: 0, ...over })

  test('the ball is set on the spot, ready after a second', () => {
    const s = open({ u: 3, v: 4, indirect: true })
    expect(s).toMatchObject({
      phase: 'restart', owner: -1, hands: false, epoch: 1, taken: null, touches: [], offside: [],
      restart: {
        kind: 'freekick', team: 0, u: 3, v: 4, indirect: true,
        readyAt: 1000 + TIMES.restartReady, person: false,
      },
    })
    expect(s.ball).toEqual({ u: 3, v: 4, h: ballRadius, du: 0, dv: 0, dh: 0 })
    expect(s.events.at(-1)).toMatchObject({ kind: 'freekick', team: 0, slot: s.restart.taker })
  })

  test('a spot off the court is brought onto it, and an unknown kind refused', () => {
    expect(open({ u: 99, v: -99 }).restart).toMatchObject({ u: L, v: -W })
    expect(open({ u: NaN, v: 0 }).restart.u).toBe(0)
    expect(() => open({ kind: 'bully' })).toThrow()
  })

  test('presses, tackles and dives in progress are dropped', () => {
    const s = setPlayer(playing(), 2, { buffered: { until: 2000 }, lunge: { until: 2000 }, dive: { until: 2000 } })
    const after = setRestart(frozen(s), { kind: 'drop', team: 0, u: 0, v: 0 })
    expect(after.players[2]).toMatchObject({ buffered: null, lunge: null, dive: null })
  })

  test('opponents are held the gap away and team mates are not', () => {
    const s = open()
    const mate = s.restart.taker === 1 ? 2 : 1
    expect(keepOut(s, mate, 1, 1)).toEqual([1, 1])
    expect(keepOut(s, s.restart.taker, 0, 0)).toEqual([0, 0])
    const [u, v] = keepOut(s, 4, 1, 1)
    expect(Math.hypot(u, v)).toBeCloseTo(c.gap)
    expect(u).toBeCloseTo(v)
    expect(keepOut(s, 4, c.gap, 1)).toEqual([c.gap, 1])
    expect(Math.hypot(...keepOut(s, 4, 0, 0))).toBeCloseTo(c.gap)
    expect(keepOut(playing(), 4, 0, 0)).toEqual([0, 0])
  })

  test('by a corner or a line they are held away without leaving the court', () => {
    for (const spot of [{ u: L, v: W }, { u: -L, v: -W }, { u: 5, v: W }]) {
      const s = open(spot)
      for (const [du, dv] of [[0, 0], [0.5, 0.5], [-0.5, -0.5], [1, 0], [0, -1]]) {
        const [u, v] = keepOut(s, 4, s.restart.u + du, s.restart.v + dv)
        expect(Math.hypot(u - s.restart.u, v - s.restart.v)).toBeGreaterThanOrEqual(c.gap - 1e-6)
        expect(Math.abs(u)).toBeLessThanOrEqual(L)
        expect(Math.abs(v)).toBeLessThanOrEqual(W)
      }
    }
  })

  test('at a kickoff nobody crosses halfway and opponents stay out of the circle', () => {
    const s = open({ kind: 'kickoff' })
    const mate = s.restart.taker === 1 ? 2 : 1
    expect(keepOut(s, mate, 3, 1)).toEqual([0, 1])
    const [u, v] = keepOut(s, 4, -2, 1)
    expect(u).toBeGreaterThanOrEqual(0)
    expect(Math.hypot(u, v)).toBeCloseTo(c.circle)
    expect(Math.hypot(...keepOut(s, 4, 0, 0))).toBeCloseTo(c.circle)
  })

  test('at a goal kick opponents stay out of the box', () => {
    const s = open({ kind: 'goalkick', team: 1, u: L - 2 })
    const [u, v] = keepOut(s, 1, L - 3, 7)
    expect(inBox(c, 1, u, v)).toBe(false)
    expect(v).toBe(7)
    expect(keepOut(s, 4, L - 3, 7)).toEqual([L - 3, 7])
  })

  test('defenders may stand on their own goal line at a close free kick', () => {
    const s = open({ u: L - 2 })
    expect(keepOut(s, 4, L, 1)).toEqual([L, 1])
  })

  test('takerSpot says where a host should stand its own taker', () => {
    const near = setPlayer(assign(playing(), 1, 'ada'), 1, { u: 2, v: 9 })
    const s = setRestart(frozen(near), { kind: 'throwin', team: 0, u: 2, v: W })
    const { u, v, fu, fv } = s.players[s.restart.taker]
    expect(takerSpot(s)).toEqual({ u, v, fu, fv })
    expect(takerSpot(playing())).toBe(null)
  })
})

describe('restart running', () => {
  // Someone is beside the flag already, so a CPU taker need not be waited for.
  const corner = (s = playing()) =>
    setRestart(frozen(setPlayer(s, 2, { u: L - 1, v: W - 1 })), { kind: 'corner', team: 0, u: L, v: W })
  const run = (s, tick) => runRestart(frozen({ ...s, tick }))
  // A person close enough to the corner to be given it.
  const adaNear = () => setPlayer(assign(playing(), 1, 'ada'), 1, { u: L - 3, v: W - 3 })

  test('it does nothing outside a restart', () => {
    const s = frozen(playing())
    expect(runRestart(s)).toBe(s)
  })

  test('the sim moves no CPU itself: they run there', () => {
    const open = corner()
    const crowded = setPlayer(open, 4, { u: L - 1, v: W - 1, du: 3 })
    expect(run(crowded, 1001).players).toEqual(crowded.players)
  })

  test('people are not moved by the sim', () => {
    const open = corner(assign(playing(), 4, 'ada'))
    const stood = setPlayer(open, 4, { u: L - 1, v: W - 1 })
    expect(run(stood, 1001).players[4]).toMatchObject({ u: L - 1, v: W - 1 })
  })

  test('a CPU takes it after 1.2 seconds', () => {
    const open = corner()
    expect(run(open, 1000 + TIMES.cpuTake - 1).touches).toEqual([])
    expect(launch).not.toHaveBeenCalled()
    const s = run(open, 1000 + TIMES.cpuTake)
    expect(launch).toHaveBeenCalledTimes(1)
    const [, slot, action] = launch.mock.calls[0]
    expect(slot).toBe(open.restart.taker)
    expect(action).toMatchObject({ kind: 'lob', n: 0, at: 1000 + TIMES.cpuTake })
    expect(Math.hypot(action.fu, action.fv)).toBeCloseTo(1)
    expect(action.fu).toBeLessThan(0)
    expect(rule(s).phase).toBe('live')
  })

  test('a person is given six seconds', () => {
    const open = corner(adaNear())
    expect(open.restart).toMatchObject({ taker: 1, deadline: 1000 + TIMES.autoTake })
    run(open, 1000 + TIMES.autoTake - 1)
    expect(launch).not.toHaveBeenCalled()
    run(open, 1000 + TIMES.autoTake)
    expect(launch).toHaveBeenCalledTimes(1)
  })

  test.each(['kickoff', 'throwin', 'corner', 'goalkick', 'freekick', 'penalty', 'drop'])(
    'every %s is eventually taken, at every size', (kind) => {
      for (const format of [2, 3, 5, 'full']) {
        const s = setRestart(frozen(playing({ format })), { kind, team: 1, u: 0, v: 0 })
        const after = run(s, s.restart.deadline)
        expect(after.touches.at(-1)).toMatchObject({ slot: s.restart.taker })
      }
    })

  test('when the taking person leaves, someone else takes and the clock restarts', () => {
    const open = corner(adaNear())
    const s = run(vacate(open, 1), 1200)
    expect(s.players[s.restart.taker]).toMatchObject({ team: 0, human: null })
    expect(s.restart).toMatchObject({ readyAt: 1200 + TIMES.restartReady, deadline: 1200 + TIMES.cpuTake })
    expect(s.epoch).toBe(open.epoch + 1)
    expect(run(s, 1201).restart).toEqual(s.restart)
  })

  test('a person joining the taking slot gets a person\'s time', () => {
    const open = corner()
    const s = run(assign(open, open.restart.taker, 'ada'), 1030)
    expect(s.restart).toMatchObject({ taker: open.restart.taker, deadline: 1030 + TIMES.autoTake })
  })

  test('with the whole side sent off the restart is still taken', () => {
    const open = corner()
    const off = { ...open, players: open.players.map((p) => (p.team === 0 ? { ...p, offUntil: 99999 } : p)) }
    const s = run(off, 1001)
    expect(s.restart).toEqual(open.restart)
    expect(s.epoch).toBe(open.epoch)
  })

  test('a taker sent off is replaced', () => {
    const open = corner()
    const s = run(setPlayer(open, open.restart.taker, { offUntil: 9000 }), 1001)
    expect(s.restart.taker).not.toBe(open.restart.taker)
  })
})

describe('taker', () => {
  const throwin = (s) => setRestart(frozen(s), { kind: 'throwin', team: 0, u: 0, v: W })
  const placed = (s) => setPlayer(setPlayer(s, 1, { u: 0, v: -1 }), 2, { u: 0, v: 9 })

  test('the nearest person within 15 m, even past a nearer CPU', () => {
    expect(throwin(placed(assign(playing(), 1, 'ada'))).restart.taker).toBe(1)
  })

  test('otherwise the nearest CPU, never the keeper', () => {
    const far = setPlayer(placed(assign(playing(), 1, 'ada')), 1, { u: -17, v: -11 })
    expect(throwin(far).restart.taker).toBe(2)
    expect(throwin(setPlayer(playing(), 0, { u: 0, v: W })).restart.taker).not.toBe(0)
  })

  test('a person takes the kickoff wherever they were', () => {
    const s = setPlayer(assign(playing({ format: 'full' }), 2, 'ada'), 2, { u: -40, v: 0 })
    expect(setRestart(frozen(s), { kind: 'kickoff', team: 0, u: 0, v: 0 }).restart.taker).toBe(2)
  })

  test('the keeper takes goal kicks and free kicks in its own box', () => {
    const s = assign(playing(), 1, 'ada')
    expect(setRestart(frozen(s), { kind: 'goalkick', team: 0, u: -L + 2, v: 0 }).restart.taker).toBe(0)
    const box = setPlayer(setPlayer(playing(), 1, { u: 0 }), 2, { u: 0 })
    expect(setRestart(frozen(box), { kind: 'freekick', team: 0, u: -L + 1, v: 0 }).restart.taker).toBe(0)
  })
})
