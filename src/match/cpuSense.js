// What CPU players can tell about the match, and how they ask to touch the
// ball. Shared by cpu.js, cpuPlan.js, cpuBall.js and keeper.js.
import { act } from './act.js'
import { LEVELS } from './config.js'
import { draw } from './edit.js'

export const clamp = (x, low, high) => Math.max(low, Math.min(high, x))
export const gap = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)

/** A unit [u, v] along (u, v), or the fallback when it has no length. */
export function unit(u, v, fallback = [1, 0]) {
  const d = Math.hypot(u, v)
  return d > 1e-6 ? [u / d, v / d] : fallback
}

export const isOff = (s, p) => s.tick < p.offUntil

/** Whether no opponent stands in the first room metres along aim, within width of it. */
export function clearAhead(s, p, [u, v], room, width) {
  return !s.players.some((q) => {
    if (q.team === p.team || isOff(s, q)) return false
    const along = (q.u - p.u) * u + (q.v - p.v) * v
    return along > 0 && along < room && Math.abs((q.u - p.u) * v - (q.v - p.v) * u) < width
  })
}

/** Players of one team still on the pitch. */
export const teamOf = (s, team) => s.players.filter((p) => p.team === team && !isOff(s, p))

/** Metres from a point to the nearest of some players, 99 for none. */
export const openness = (at, others) => others.reduce((least, p) => Math.min(least, gap(at, p)), 99)

/**
 * How well a team's CPU players play. opts.levels, one for each team, overrides
 * the match level.
 */
export const levelOf = (s, team) => LEVELS[s.opts.levels?.[team] ?? s.level]

/**
 * How well a team's CPU keeper keeps goal. A side with people on it gets one at
 * least as good as the keeper they face, and never a poor one.
 */
export const keepingOf = (s, team) => (s.players.some((p) => p.team === team && p.human !== null)
  ? LEVELS[Math.max(1, s.opts.levels?.[1 - team] ?? s.level)]
  : levelOf(s, team))

/** CPU opponents of the people playing are slowed on Easy. */
export const paceOf = (s, team) =>
  s.players.some((p) => p.team !== team && p.human !== null) ? levelOf(s, team).speed : 1

/**
 * Ask for an action the way a person does. A refusal changes nothing, and the
 * ack and nak that people wait on are left alone.
 */
export function cpuAct(s, slot, kind, [fu, fv], power = 0.5) {
  const n = Math.max(s.ack[slot] ?? 0, s.nak[slot] ?? 0) + 1
  const { state, ok } = act(s, slot, { kind, fu, fv, power, n, at: s.tick }, [])
  return ok ? { ...state, ack: s.ack, nak: s.nak } : s
}

/** An aim turned by up to the team's noise. @returns {[number[], object]} */
export function scatter(s, [u, v], team, share = 1) {
  const [value, next] = draw(s)
  const turn = (value * 2 - 1) * levelOf(s, team).noise * share
  const cos = Math.cos(turn), sin = Math.sin(turn)
  return [[u * cos - v * sin, u * sin + v * cos], next]
}
