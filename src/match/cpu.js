// CPU players: every slot with human === null. Each thinks every TIMES.think
// ticks, staggered by slot, a reaction time behind a change of the ball, and
// moves every tick. Keepers go through keeper(). Touches go through act(), the
// same way as a person's, and restarts are left to restarts.js. levelOf sets
// how good each team is; chance comes only from the seed.
import { TIMES, SPEED, ticks } from './config.js'
import { court } from './court.js'
import { formation } from './state.js'
import { keeper } from './keeper.js'
import { steer, stand, approach, fetch, spaced } from './cpuMove.js'
import { choose, chase, paceFor } from './cpuPlan.js'
import { carrier, dribble, tackles } from './cpuBall.js'
import { gap, isOff, levelOf } from './cpuSense.js'

// Phases in which everyone goes back to line up.
const lining = ['countdown', 'goal', 'halftime']

const dueNow = (s, p) => (s.tick + p.slot) % TIMES.think === 0

// How soon a player turns to a ball his own side has sent.
const expected = ticks(0.1)

function sentOn(s, p) {
  const touch = s.touches.at(-1)
  return s.owner < 0 && touch?.team === p.team && (touch.kind === 'pass' || touch.kind === 'lob')
}

/** The plan to follow this tick: the old one until it is time to look again. */
function think(s, field, p) {
  const old = p.think
  const fresh = () => ({ ...choose(s, field, p), epoch: s.epoch, noticed: 0 })
  if (!old || old.epoch === undefined || old.job === 'carry' || old.job === 'spot') return fresh()
  if (old.epoch !== s.epoch) {
    if (!old.noticed) return { ...old, noticed: s.tick }
    const { reaction } = levelOf(s, p.team)
    // A ball from his own side is expected: he turns to it almost at once.
    return s.tick - old.noticed >= (sentOn(s, p) ? Math.min(expected, reaction) : reaction) ? fresh() : old
  }
  return dueNow(s, p) ? { ...fresh(), noticed: old.noticed } : old
}

function go(s, field, p, plan, target, speed) {
  return { ...approach(s, field, p, target, speed), think: plan }
}

function lineUp(s, field, p) {
  // Ends swap after the break: walk to where they will be.
  const dir = s.phase === 'halftime' ? -s.sides[p.team] : s.sides[p.team]
  const spot = formation(field, dir)[p.slot % field.side]
  const plan = { job: 'spot', u: spot.u, v: spot.v }
  return go(s, field, p, plan, plan, gap(p, plan) > 4 ? SPEED.sprint : SPEED.jog)
}

/** During a shootout all but the taker wait in the centre circle. */
function waiting(s, field, p) {
  const i = p.slot % field.side
  const spot = { job: 'spot', u: (p.team ? 1 : -1) * (0.8 + (i % 2) * 0.9), v: (i - field.side / 2) * 0.8 }
  return go(s, field, p, spot, spot, SPEED.jog)
}

/** One CPU outfield player, or anyone sent off, a tick on. */
function move(s, field, p) {
  if (p.human !== null) return p
  if (isOff(s, p)) {
    // Sent off: wait by the touchline.
    const bench = { job: 'spot', u: p.u, v: -field.halfWidth - 0.5 }
    return { ...steer(s, field, p, bench, SPEED.jog), think: bench }
  }
  // Keepers are keeper()'s.
  if (p.role !== 'field') return p
  if (s.phase === 'restart' && s.restart.taker === p.slot) return { ...fetch(s, field, p), think: null }
  if (s.shootout) return waiting(s, field, p)
  if (lining.includes(s.phase) || s.restart?.kind === 'kickoff') return lineUp(s, field, p)
  if (s.phase !== 'live' && s.phase !== 'restart') return stand(p)
  if (s.owner === p.slot) {
    const { at, speed } = dribble(s, field, p)
    return go(s, field, p, { ...at, epoch: s.epoch, noticed: 0 }, at, speed)
  }
  const plan = think(s, field, p)
  const target = plan.job === 'press' && s.phase === 'live' && !plan.noticed ? chase(s, field, p) : plan
  return go(s, field, p, plan, target, paceFor(p, plan))
}

/**
 * @param {import('./state.js').MatchState} s
 * @returns {import('./state.js').MatchState}
 */
export function cpu(s) {
  if (s.phase === 'lobby' || s.phase === 'fulltime') return s
  if (s.players.every((p) => p.human !== null)) return s
  const field = court(s.pitch, s.format)
  // Everyone moves from the same picture of the tick.
  let next = { ...s, players: s.players.map((p) => move(s, field, p)) }
  for (const p of s.players) {
    if (p.role === 'keeper' && p.human === null) next = keeper(next, p.slot)
  }
  next = spaced(next, field)
  if (next.owner >= 0) next = carrier(next, field)
  return tackles(next)
}
