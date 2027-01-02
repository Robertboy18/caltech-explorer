import { expect, test } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { ownedBall, possession } from '../src/match/control.js'
import { fireBuffered, kickFor, launch } from '../src/match/kicks.js'
import { act } from '../src/match/act.js'
import { referee, start } from '../src/match/referee.js'
import { keepOut, runRestart, setRestart } from '../src/match/restarts.js'
import { cpu } from '../src/match/cpu.js'
import { keeper } from '../src/match/keeper.js'
import { step } from '../src/match/sim.js'
import { createMatch } from '../src/match/state.js'
import { setOwner, setPlayer } from '../src/match/edit.js'
import { kickAt } from '../src/match/cpuBall.js'
import { court } from '../src/match/court.js'
import { ballRadius } from '../src/gameplay/soccer.js'

test('the agreed seams exist', () => {
  const seams = {
    ownedBall, possession, kickFor, launch, fireBuffered, act,
    start, referee, setRestart, runRestart, keepOut, cpu, keeper,
  }
  for (const [name, fn] of Object.entries(seams)) expect(typeof fn, name).toBe('function')
})

test('the sim stays pure and bundles for the Worker', () => {
  const dir = new URL('../src/match/', import.meta.url)
  for (const file of readdirSync(dir)) {
    const code = readFileSync(new URL(file, dir), 'utf8')
    expect(code, file).not.toMatch(/Math\.random|\bDate[.(]|\bdocument\.|\bwindow\.|console\.|from 'three/)
    for (const [, from] of code.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g))
      expect(from, file).toMatch(/^\.{1,2}\/.+\.js$/)
    expect(code.split('\n').length, file).toBeLessThan(400)
  }
})

const ballAt = (u, v) => ({ u, v, h: ballRadius, du: 0, dv: 0, dh: 0 })
const live = (opts) => ({ ...createMatch(opts), phase: 'live', tick: 1000, played: 1 })

test('with no outfield mate, an automatic take goes to the keeper', () => {
  for (const kind of ['throwin', 'freekick', 'kickoff']) {
    const at = kind === 'kickoff' ? { u: 0, v: 0 } : { u: 2, v: court(0, 2).halfWidth }
    let s = setRestart(live({ format: 2 }), { kind, team: 0, ...at })
    while (!s.players.some((p) => p.cool > s.tick)) s = step(s)
    const keeperAt = s.players[0]
    const toKeeper = [keeperAt.u - s.ball.u, keeperAt.v - s.ball.v]
    const sent = [s.ball.du, s.ball.dv]
    const cos = (toKeeper[0] * sent[0] + toKeeper[1] * sent[1]) / Math.hypot(...toKeeper) / Math.hypot(...sent)
    expect(cos, kind).toBeGreaterThan(0.99)
  }
})

test('a CPU does not play the ball toward its own goal from close in', () => {
  // The keeper has it in front of him and his mate is behind, cutting across.
  let s = setPlayer(live({ format: 2 }), 0, { u: -10.9, v: 1.5, fu: 1, fv: 0 })
  s = setPlayer(s, 1, { u: -12.2, v: 3.4, du: 0, dv: -8 })
  s = { ...setOwner(s, 0, 'trap'), ball: ballAt(-10.4, 1.4) }
  expect(kickAt(s, 0, 'pass', s.players[1])).toBe(s)
  const upfield = kickAt(s, 0, 'pass', { u: 0, v: 4 })
  expect(upfield.ball.du).toBeGreaterThan(0)
})

test('a carried ball is not taken into the carrier\'s own goal, but is into the other', () => {
  const L = court(0, 3).halfLength
  const carried = (u, fu) => {
    let s = setPlayer(live(), 1, { human: 'a', u, v: 0 })
    s = { ...setOwner(s, 1, 'trap'), ball: ballAt(u, 0) }
    for (let i = 0; i < 40 && s.phase === 'live'; i++) {
      u += (fu * 4) / 60
      s = step(s, { bodies: { 1: { u, v: 0, du: fu * 4, dv: 0, fu, fv: 0 } } })
    }
    return s
  }
  const own = carried(-L + 1, -1)
  expect(own.score).toEqual([0, 0])
  expect(own.ball.u).toBeGreaterThanOrEqual(-L)
  expect(carried(L - 1, 1).score).toEqual([1, 0])
})

test('a match may be a single period', () => {
  expect(createMatch().opts.halves).toBe(2)
  expect(createMatch({ halves: 1 }).opts.halves).toBe(1)
  let s = { ...live({ halves: 1, minutes: 1 }), played: 3600, ball: ballAt(0, 0) }
  s = setOwner(s, 1, 'trap')
  expect(step(s).phase).toBe('fulltime')
})

test('a CPU that has taken a restart leaves the ball for someone else', () => {
  let s = setRestart(live(), { kind: 'throwin', team: 0, u: 0, v: 12 })
  const { taker } = s.restart
  while (s.phase === 'restart') s = step(s)
  // The ball comes straight back to the thrower, with everyone else far off.
  for (const p of s.players) if (p.slot !== taker) s = setPlayer(s, p.slot, { human: 'x' + p.slot, u: -15, v: p.slot - 8 })
  s = setPlayer(s, taker, { u: 0, v: 8, cool: 0 })
  s = { ...s, ball: ballAt(0.3, 8) }
  for (let i = 0; i < 60; i++) s = step(s)
  expect(s.touches.map((t) => t.slot)).toEqual([taker])
  expect(s.phase).toBe('live')
})
