// Cards and the sin bin.
import { describe, expect, test } from 'vitest'
import { contacts } from '../src/match/fouls.js'
import { book } from '../src/match/cards.js'
import { act } from '../src/match/act.js'
import { step } from '../src/match/sim.js'
import { possession } from '../src/match/control.js'
import { setRestart } from '../src/match/restarts.js'
import { flagsOf, FLAGS } from '../src/match/wire.js'
import { TIMES } from '../src/match/config.js'
import {
  W, ball, carrying, frozen, live, lunging, rule, set,
} from './matchLawsRig.js'

// Slot 1 carries at the origin facing +u, so +u is from behind it.
const behind = (kind = 'tackle', more = {}) =>
  lunging(set(carrying(live()), 4, { u: -0.7, v: 0 }), 4, kind, 1, 0, more)
const cardsOf = (s) => contacts(frozen(s)).pending ?? []

describe('cards', () => {
  test('a foul from in front earns none', () => {
    const s = lunging(set(ball(set(live(), 1, { u: 0, v: 0, fu: 1 }), 9, 9), 4, { u: 0.7, v: 0 }), 4, 'tackle', -1)
    expect(contacts(frozen(s)).foul).toBeTruthy()
    expect(cardsOf(s)).toEqual([])
  })

  test.each([[50, true], [70, false]])('facings %s degrees apart count as from behind: %s', (degrees, yes) => {
    const turn = (degrees * Math.PI) / 180
    let s = set(ball(live(), 9, 9), 1, { u: 0, v: 0, fu: 1, fv: 0 })
    const fu = Math.cos(turn), fv = Math.sin(turn)
    s = lunging(set(s, 4, { u: -0.7 * fu, v: -0.7 * fv }), 4, 'tackle', fu, fv)
    expect(cardsOf(s)).toEqual(yes ? [{ slot: 4, card: 'yellow' }] : [])
  })

  test('from behind and the man first is a yellow', () => {
    expect(cardsOf(behind())).toEqual([{ slot: 4, card: 'yellow' }])
  })

  test('a slide from behind at a sprint with the ball 1.5 m off is a red', () => {
    const far = (s) => ball(s, 2, 0)
    expect(cardsOf(far(behind('slide', { sprint: true })))).toEqual([{ slot: 4, card: 'red' }])
    expect(cardsOf(far(behind('slide', { sprint: false })))).toEqual([{ slot: 4, card: 'yellow' }])
    expect(cardsOf(far(behind('tackle', { sprint: true })))).toEqual([{ slot: 4, card: 'yellow' }])
    expect(cardsOf(behind('slide', { sprint: true }))).toEqual([{ slot: 4, card: 'yellow' }])
  })

  test('a follow through after reaching the ball earns none', () => {
    const s = ball(behind('tackle', { clean: true }), 3, 0)
    expect(contacts(frozen(s)).foul).toBeTruthy()
    expect(cardsOf(s)).toEqual([])
  })

  const booked = (s, card = 'yellow') => book({ ...s, pending: [{ slot: 4, card }] })

  test('showing a yellow books them, tells the views and adds time', () => {
    const s = booked(live())
    expect(s.players[4]).toMatchObject({ yellow: 1, offUntil: 0 })
    expect(s.events.at(-1)).toMatchObject({ kind: 'card', slot: 4, team: 1, power: 1 })
    expect(s.added).toBe(TIMES.booking)
    expect(s.pending).toEqual([])
    expect(flagsOf(s, s.players[4]) & FLAGS.booked).toBeTruthy()
  })

  test('two yellows are a red', () => {
    const s = booked(booked(live()))
    expect(s.events.at(-1)).toMatchObject({ kind: 'card', power: 2 })
    expect(s.players[4].offUntil).toBe(1000 + TIMES.sinBin)
    expect(flagsOf(s, s.players[4]) & FLAGS.off).toBeTruthy()
  })

  test('a red takes the ball off them and ends what they were doing', () => {
    const had = set({ ...carrying(live(), 4), pending: [{ slot: 4, card: 'red' }] }, 4, { buffered: { until: 5000 } })
    const s = book(had)
    expect(s.owner).toBe(-1)
    expect(s.players[4]).toMatchObject({ buffered: null, lunge: null })
  })

  test('a card waits for the stoppage, and that shows it', () => {
    const s = setRestart({ ...live(), pending: [{ slot: 4, card: 'red' }] }, { kind: 'freekick', team: 0, u: 0, v: 0 })
    expect(s.pending).toEqual([])
    expect(s.players[4].offUntil).toBeGreaterThan(s.tick)
    expect(s.restart.taker).not.toBe(4)
    expect(s.events.map((e) => e.kind).slice(-2)).toEqual(['card', 'freekick'])
  })
})

describe('the sin bin', () => {
  const sent = (s = live()) => book({ ...s, pending: [{ slot: 4, card: 'red' }] })
  const offFor = (s) => s.players[4].offUntil - s.tick

  test('lasts 60 seconds of play', () => {
    let s = sent()
    for (let i = 0; i < 100; i++) s = rule({ ...s, tick: s.tick + 1 })
    expect(offFor(s)).toBe(TIMES.sinBin - 100)
    for (let i = 0; i < TIMES.sinBin - 100; i++) s = rule({ ...s, tick: s.tick + 1, played: 0, added: 1e6 })
    expect(offFor(s)).toBeLessThanOrEqual(0)
    expect(flagsOf(s, s.players[4]) & FLAGS.off).toBeFalsy()
  })

  test('does not count half time, nor the wait for a first kickoff', () => {
    for (const stopped of [
      { phase: 'halftime', until: 1e9 },
      { phase: 'restart', played: 0, restart: { kind: 'kickoff', team: 0, u: 0, v: 0, taker: 1, readyAt: 1e9, deadline: 1e9 } },
    ]) {
      let s = { ...sent(), ...stopped }
      for (let i = 0; i < 200; i++) s = rule({ ...s, tick: s.tick + 1 })
      expect(offFor(s)).toBe(TIMES.sinBin)
    }
  })

  test('leaves the team short: no touching, no tackling, no kicking', () => {
    let s = set(sent(), 4, { u: 0, v: 0, human: 'ann' })
    s = ball(s, 0.5, 0)
    expect(possession(s).owner).toBe(-1)
    for (const kind of ['tackle', 'shot'])
      expect(act(s, 4, { kind, fu: 1, fv: 0, power: 0.5, n: 1, at: s.tick }).ok).toBe(false)
  })

  test('a CPU sent off waits beyond the touchline, then plays again', () => {
    let s = { ...sent(ball(live(), 0, 0)), opts: { ...live().opts, walls: true } }
    for (let i = 0; i < 600; i++) s = step({ ...s, touches: [] })
    expect(s.players[4].v).toBeLessThan(-W)
    s = set({ ...s, touches: [] }, 4, { bin: 1 })
    for (let i = 0; i < 300; i++) s = step({ ...s, touches: [] })
    expect(s.players[4].v).toBeGreaterThan(-W)
  })

  test('at a kickoff a person sent off is not stood on the court', () => {
    const s = set(sent(), 4, { u: 3, v: -W - 0.5, human: 'ann' })
    const after = setRestart(s, { kind: 'kickoff', team: 0, u: 0, v: 0 })
    expect(after.players[4]).toMatchObject({ u: 3, v: -W - 0.5 })
  })
})
