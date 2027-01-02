// Set pieces for the law tests: a live 3 a side match with everyone parked out
// of the way until a test places them. Team 0 is slots 0..2 and attacks +u.
import { assign, createMatch } from '../src/match/state.js'
import { referee } from '../src/match/referee.js'
import { contacts } from '../src/match/fouls.js'
import { court } from '../src/match/court.js'
import { addTouch } from '../src/match/edit.js'
import { TIMES } from '../src/match/config.js'
import { ballRadius } from '../src/gameplay/soccer.js'

export const c = court(0, 3)
export const L = c.halfLength, W = c.halfWidth

export const frozen = (o) => {
  if (o && typeof o === 'object') Object.values(o).forEach(frozen)
  return Object.freeze(o)
}

export const set = (s, slot, patch) =>
  ({ ...s, players: s.players.map((p, i) => (i === slot ? { ...p, ...patch } : p)) })

export const ball = (s, u, v, more = {}) =>
  ({ ...s, ball: { u, v, h: ballRadius, du: 0, dv: 0, dh: 0, ...more } })

export function live(opts = {}) {
  const base = createMatch({ seed: 5, level: 1, ...opts })
  const side = base.players.length / 2
  const at = court(base.pitch, base.format)
  const players = base.players.map((p) => ({
    ...p,
    u: p.role === 'keeper' ? (p.team ? 1 : -1) * (at.halfLength - 1) : (p.team ? 1 : -1) * (3 + p.slot % side),
    v: p.role === 'keeper' ? 0 : (p.team ? 1 : -1) * (at.halfWidth - 2),
  }))
  return { ...base, phase: 'live', tick: 1000, played: 100, players }
}

/** A tackle or slide already under way, heading along (fu, 0) unless fv given. */
export function lunging(s, slot, kind = 'tackle', fu = 1, fv = 0, more = {}) {
  const long = kind === 'slide' ? TIMES.slide : TIMES.lunge
  return set(s, slot, {
    lunge: { kind, start: s.tick - 2, until: s.tick + long, fu, fv, hit: false, ...more },
    fu, fv,
  })
}

/** Slot 1 at (u, v) facing fu with the ball at its feet. */
export function carrying(s, slot = 1, u = 0, v = 0, fu = 1) {
  const placed = set(s, slot, { u, v, fu, fv: 0 })
  return {
    ...addTouch(ball(placed, u + fu * 0.55, v), slot, 'trap'),
    owner: slot, ownedAt: placed.tick - 120,
  }
}

/** Contacts, then the referee's ruling on them. */
export const judge = (s) => referee(contacts(frozen(s)), s.ball)
/** The referee on a tick in which nothing moved. */
export const rule = (s) => referee(frozen(s), s.ball)
export const later = (s, n) => ({ ...s, tick: s.tick + n })
export const kinds = (s) => s.events.map((e) => e.kind)
export const person = (s, slot, id = 'p' + slot) => assign(s, slot, id)
