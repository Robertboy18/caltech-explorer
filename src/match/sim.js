// The tick: the same state and inputs always give the same match, in the
// browser and in the room. The step order is set out in state.js.
import { DT } from './config.js'
import { court } from './court.js'
import { cloneMatch } from './state.js'
import { cpu } from './cpu.js'
import { contacts } from './fouls.js'
import { ownedBall, possession } from './control.js'
import { fireBuffered } from './kicks.js'
import { stepBall } from './ball.js'
import { runRestart } from './restarts.js'
import { referee } from './referee.js'
import { emit } from './edit.js'

const bodyFields = ['u', 'v', 'du', 'dv', 'fu', 'fv']
// Softer strikes of the woodwork and walls than this are not worth a sound.
const audible = 0.8

const usable = (body) => Boolean(body) && bodyFields.every((k) => Number.isFinite(body[k]))

/** A person where their host says they are, else standing where they were. */
function placed(p, body) {
  if (!usable(body)) return p.du || p.dv ? { ...p, du: 0, dv: 0 } : p
  const { u, v, du, dv, fu, fv } = body
  const length = Math.hypot(fu, fv)
  const facing = length > 1e-6 ? { fu: fu / length, fv: fv / length } : { fu: p.fu, fv: p.fv }
  return { ...p, u, v, du, dv, ...facing }
}

function bodies(s, input) {
  const players = s.players.map((p) => (p.human === null ? p : placed(p, input?.bodies?.[p.slot])))
  return players.every((p, i) => p === s.players[i]) ? s : { ...s, players }
}

function flown(s, field) {
  const { ball, bounce, post } = stepBall(s.ball, field, s.opts.walls)
  let next = { ...s, ball }
  if (bounce > audible) next = emit(next, 'bounce', { power: bounce })
  if (post > audible) next = emit(next, 'post', { power: post })
  return next
}

/** Carried by its owner, left in a keeper's hands, or flying. */
function moveBall(s) {
  const { owner, hands, phase } = s
  if (owner >= 0) {
    if (hands) return s
    const field = court(s.pitch, s.format), p = s.players[owner]
    return { ...s, ball: ownedBall(s.ball, p, DT, field, s.opts.walls, -s.sides[p.team]) }
  }
  const flying = phase === 'live' || phase === 'goal' || phase === 'shootout'
  return flying ? flown(s, court(s.pitch, s.format)) : s
}

/**
 * One tick.
 * @param {import('./state.js').MatchState} s  not changed
 * @param {import('./state.js').Input} [input]
 * @returns {import('./state.js').MatchState}
 */
export function step(s, input) {
  const before = s.ball
  const moved = bodies({ ...s, tick: s.tick + 1 }, input)
  const played = moveBall(fireBuffered(possession(contacts(cpu(moved)))))
  return referee(runRestart(played), before)
}

/**
 * Step until toTick with the same input each tick. Deciding how far behind is
 * too far to replay is the host's business.
 * @param {import('./state.js').MatchState} s  not changed
 * @param {number} toTick
 * @param {import('./state.js').Input} [input]
 * @returns {import('./state.js').MatchState} s itself if there is nothing to do
 */
export function advance(s, toTick, input) {
  const to = Math.floor(toTick)
  if (!Number.isFinite(to) || to <= s.tick) return s
  let next = cloneMatch(s)
  while (next.tick < to) next = step(next, input)
  return next
}
