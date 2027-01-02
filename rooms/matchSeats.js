// Who sits where in the room's match, and the record of it every member sees,
// world.football. The engine knows people by string ids; the room's own player
// ids are numbers.
//
// s.match is the engine's state with the room's own fields beside it:
//   joining [{slot, id, since}]  people on their way to a slot a CPU still plays
//   order [id]                   longest seated first
//   organiser id|null, startsAt room ms, emptyAt tick|undefined
import { assign, vacate, createMatch, summary } from '../src/match/state.js'
import { TIMES } from '../src/match/config.js'
import { court } from '../src/match/court.js'
import { setPlayer } from '../src/match/edit.js'
import { toPitch } from '../src/gameplay/soccer.js'

const memories = new WeakMap()

/** What is never saved: lag history, motion, idle timers and the last frame. */
export function memory(s) {
  let run = memories.get(s)
  if (!run || run.match !== s.match?.id) {
    run = {
      match: s.match?.id, n: run?.n ?? 0, sent: null, dirty: true,
      history: [], motion: new Map(), away: new Map(), idle: new Map(),
    }
    memories.set(s, run)
  }
  return run
}

export const memberOf = (s, id) => s.players.find((p) => String(p.id) === id)
const held = (m, p) => Boolean(p.reserved) && m.tick < p.reserved.until
/** The slot held for a dropped person, else -1. */
export const reservedSlot = (m, id) => m.players.findIndex((p) => held(m, p) && p.reserved.id === id)
/** The slot a person plays or is on the way to, else -1. */
export const seatOf = (m, id) =>
  m.joining.find((j) => j.id === id)?.slot ?? m.players.findIndex((p) => p.human === id)
export const deserted = (m) =>
  !m.joining.length && m.players.every((p) => p.human === null && !held(m, p))

const busy = (m, slot) => m.owner === slot || m.restart?.taker === slot

/** How far a pose is from a slot's player, on the match's pitch. */
export function distanceTo(m, pose, slot) {
  if (!pose || pose.room) return Infinity
  const [u, v] = toPitch(m.pitch, pose.x, pose.z)
  return Math.hypot(u - m.players[slot].u, v - m.players[slot].v)
}

/**
 * A free outfield slot, else -1. Team -1 takes the one with fewer people. The
 * person's own sin bin comes first, and another's last. Then a CPU without the
 * ball is preferred, then the one nearest the person.
 */
export function openSlot(m, team, pose, id) {
  const coming = new Set(m.joining.map((j) => j.slot))
  const people = (t) =>
    m.players.filter((p) => p.team === t && (p.human !== null || coming.has(p.slot))).length
  const teams = team === -1 ? [0, 1].sort((a, b) => people(a) - people(b)) : [team]
  const served = (p) => (!(p.bin > 0) ? 0 : id && p.binOf === id ? -2e6 : 2e6)
  const rank = (p) =>
    served(p) + (busy(m, p.slot) ? 1e6 : 0) + Math.min(1e5, distanceTo(m, pose, p.slot))
  for (const t of teams) {
    const open = m.players.filter((p) =>
      p.team === t && p.role === 'field' && p.human === null && !held(m, p) && !coming.has(p.slot))
    if (open.length) return open.reduce((a, b) => (rank(b) < rank(a) ? b : a)).slot
  }
  return -1
}

const others = (m, id) => m.joining.filter((j) => j.id !== id)

/**
 * Seat a person. Before play they have the slot at once; in play it stays with
 * the CPU until they arrive (matchPeople.js).
 */
export function seat(m, slot, id) {
  const order = m.order.includes(id) ? m.order : [...m.order, id]
  if (m.phase === 'lobby' || m.phase === 'countdown')
    return { ...assign(m, slot, id), joining: others(m, id), order }
  return { ...m, joining: [...others(m, id), { slot, id, since: m.tick }], order }
}

/** Give up every claim a person has on the match. */
export function unseat(m, id) {
  let next = { ...m, joining: others(m, id) }
  for (const p of m.players)
    if (p.human === id || p.reserved?.id === id) next = vacate(next, p.slot)
  return next
}

/**
 * A dropped person: the CPU plays on and the slot waits for them, whether they
 * had it yet or were still on their way.
 */
export function reserve(m, id, tick) {
  const next = { ...m, joining: others(m, id) }
  const reserved = { id, until: Math.max(m.tick, tick) + TIMES.reserve }
  const coming = m.joining.find((j) => j.id === id)
  if (coming) return setPlayer(next, coming.slot, { reserved })
  const slot = m.players.findIndex((p) => p.human === id)
  if (slot < 0) return next
  return setPlayer(vacate(next, slot, { reserve: true }), slot, { reserved })
}

/** The same lobby with more slots, everyone keeping their team. */
export function resize(m, format) {
  const { minutes, decider, walls, halves } = m.opts
  // Too few a side to have had offside: the larger one has what is usual.
  const offside = m.format < 3 ? undefined : m.opts.offside
  const { id, seed, tick, pitch, level } = m
  court(pitch, format)
  let next = createMatch({ id, seed, tick, pitch, level, format, minutes, offside, decider, walls, halves })
  next = { ...next, joining: [], order: m.order, organiser: m.organiser, startsAt: m.startsAt }
  for (const p of m.players) {
    const person = p.human ?? (held(m, p) ? p.reserved.id : null)
    if (person === null) continue
    const slot = openSlot(next, p.team)
    next = assign(next, slot, person)
    // A held seat keeps the time it had left.
    if (p.human === null) next = setPlayer(vacate(next, slot), slot, { reserved: p.reserved })
  }
  return next
}

// The organiser keeps the role while they have any claim; else it passes to the
// longest seated person, or to nobody until someone joins.
function settled(m) {
  const seated = (id) => seatOf(m, id) >= 0
  const claims = (id) => seated(id) || reservedSlot(m, id) >= 0
  const order = m.order.filter(claims)
  const organiser = m.organiser && claims(m.organiser) ? m.organiser : order.find(seated) ?? null
  if (order.length === m.order.length && organiser === m.organiser) return m
  return { ...m, order, organiser }
}

function recordOf(m) {
  const base = summary(m)
  const coming = m.joining.map((j) => ({ slot: j.slot, team: m.players[j.slot].team, id: j.id }))
  const roster = [...base.roster, ...coming].sort((a, b) => a.slot - b.slot)
  return { ...base, roster, organiser: m.organiser, startsAt: m.startsAt }
}

/** Bring world.football up to date; true if it changed. */
export function record(s) {
  if (s.match) s.match = settled(s.match)
  const next = s.match ? recordOf(s.match) : null
  if (JSON.stringify(next) === JSON.stringify(s.world.football ?? null)) return false
  s.world.football = next
  memory(s).dirty = true
  return true
}
