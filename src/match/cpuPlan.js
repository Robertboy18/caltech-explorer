// Where a CPU outfield player wants to be: one presser, support spots when its
// side has the ball, cover and marking when it does not. A plan is plain data
// kept in players[slot].think.
import { REACH, SPEED } from './config.js'
import { laneSafe, passSpeedFor } from './kicks.js'
import { offsideBy, offsideLimit } from './offside.js'
import { ownPass } from './control.js'
import { clamp, gap, unit, teamOf, openness, levelOf } from './cpuSense.js'

const spotsAlong = [-0.15, 0.2, 0.5, 0.72]
const spotsAcross = [-0.7, -0.35, 0, 0.35, 0.7]
// The most seconds ahead a presser looks when cutting off a carrier.
const furthest = 0.8
// Where a marker stands: toward its own goal and toward the ball.
const goalSide = 1.2, ballSide = 1.1
// The most a presser swings goal side of a person's run.
const goalSideRun = 2
// How far short of the offside line a run stops, and the share of what a passer
// misses that it strays past it.
const margin = 0.3, stray = 0.8
// How far a CPU keeps from a team mate's person on the ball.
const courtesy = 3

const plan = (job, at) => ({ job, u: at.u, v: at.v })
const outfield = (players) => players.filter((p) => p.role === 'field')
const goalOf = (s, field, team) => ({ u: -s.sides[team] * field.halfLength, v: 0 })

/** The side with the ball, or the right to it; -1 for neither. */
export function possessor(s) {
  if (s.phase === 'restart') return s.restart.team
  if (s.owner >= 0) return s.players[s.owner].team
  return s.touches.at(-1)?.team ?? -1
}

/** Where a loose ball will have rolled to in t seconds, inside the court. */
function rolled(ball, field, t) {
  const pace = Math.hypot(ball.du, ball.dv)
  // Roughly the turf's drag at the speed it has now.
  const drag = 1.1 + 0.22 * pace
  const time = Math.min(t, pace / drag)
  const far = pace ? (pace * time - (drag * time * time) / 2) / pace : 0
  return {
    u: clamp(ball.u + ball.du * far, -field.halfLength, field.halfLength),
    v: clamp(ball.v + ball.dv * far, -field.halfWidth, field.halfWidth),
  }
}

/** Where a carried ball will be by the time the player could get across. */
function cutOff(s, field, p, owner) {
  const lead = Math.min(gap(p, s.ball) / SPEED.sprint, furthest)
  return {
    u: clamp(s.ball.u + owner.du * lead, -field.halfLength, field.halfLength),
    v: clamp(s.ball.v + owner.dv * lead, -field.halfWidth, field.halfWidth),
  }
}

/** The first place along the ball's way that a player can reach in time. */
export function intercept(s, field, p) {
  const owner = s.players[s.owner]
  if (owner) return cutOff(s, field, p, owner)
  for (let t = 0.1; t < 2.5; t += 0.2) {
    const at = rolled(s.ball, field, t)
    if (gap(p, at) <= SPEED.sprint * t) return at
  }
  return rolled(s.ball, field, 2.5)
}

// A person counts as going for the ball when near it or heading there.
function goingFor(s, p) {
  const [u, v] = unit(s.ball.u - p.u, s.ball.v - p.v)
  return gap(p, s.ball) < 4 || p.du * u + p.dv * v > 1.5
}

// A CPU may not follow up its own restart, and leaves alone its own pass and a
// ball he can tell he is offside for.
const leaves = (s, p) => s.taken?.slot === p.slot || ownPass(s, p) ||
  (Boolean(s.offside?.includes(p.slot)) && offsideBy(s, p) > levelOf(s, p.team).judge)

/** The one of a team who should go to the ball now, -1 for none. */
export function presser(s, field, team) {
  if (s.phase !== 'live') return -1
  if (s.owner >= 0 && (s.players[s.owner].team === team || s.hands)) return -1
  let best = -1, least = Infinity
  for (const p of outfield(teamOf(s, team))) {
    // A CPU may not follow up its own restart, and leaves its own pass alone.
    if (p.human !== null ? !goingFor(s, p) : leaves(s, p)) continue
    // Keep the job unless someone is clearly quicker.
    const time = gap(p, intercept(s, field, p)) / SPEED.sprint +
      (s.tick < p.stun ? 1 : 0) - (p.think?.job === 'press' ? 0.15 : 0)
    if (time < least) {
      least = time
      best = p.slot
    }
  }
  return best
}

/**
 * How far up its attacking way a runner goes. The weaker the level, the more he
 * strays past the line.
 */
function runLimit(s, team) {
  if (!s.opts.offside) return Infinity
  return offsideLimit(s, team) - margin + levelOf(s, team).judge * stray
}

function spotScore(s, field, p, from, spot, others) {
  const dir = s.sides[p.team], goal = { u: dir * field.halfLength, v: 0 }
  const d = gap(from, spot)
  let score = laneSafe(from, spot, others.opponents, passSpeedFor(d)) ? 2 : 0
  if (gap(spot, goal) < field.length * 0.5 && laneSafe(spot, goal, others.opponents, 20)) score += 1
  score += 2 * Math.max(0, 1 - Math.abs(d - 0.3 * field.length) / (0.3 * field.length))
  score += Math.min(openness(spot, others.opponents), 5) / 5
  if (others.mates.some((m) => gap(spot, m.think?.job === 'support' ? m.think : m) < 6)) score -= 2
  // A little loyalty stops it dithering between two spots.
  return score - gap(p, spot) / field.length
}

/** The best of a small grid of places to receive a pass. */
function support(s, field, p, from) {
  const dir = s.sides[p.team], limit = runLimit(s, p.team)
  const others = {
    opponents: outfield(teamOf(s, 1 - p.team)),
    mates: outfield(teamOf(s, p.team)).filter((m) => m !== p && m.slot !== s.owner),
  }
  let best = from, most = -Infinity
  for (const along of spotsAlong) {
    for (const across of spotsAcross) {
      const spot = { u: dir * Math.min(along * field.halfLength, limit), v: across * field.halfWidth }
      const score = spotScore(s, field, p, from, spot, others)
      if (score > most) {
        most = score
        best = spot
      }
    }
  }
  return plan('support', best)
}

function attack(s, field, p, from, carrier) {
  const free = outfield(teamOf(s, p.team)).filter((m) => m.slot !== carrier)
  const dir = s.sides[p.team]
  // With numbers to spare, one stays behind the ball.
  if (free.length >= 3 && free.at(-1).slot === p.slot)
    return plan('cover', { u: s.ball.u - dir * 0.25 * field.length, v: s.ball.v * 0.4 })
  // With the law in force, one of them plays on the last defender's shoulder.
  if (s.opts.offside && free.length >= 3 && free[0].slot === p.slot) return shoulder(s, field, p)
  return support(s, field, p, from)
}

/** Up with the line, keeping to the side he is on. */
function shoulder(s, field, p) {
  const u = Math.min(runLimit(s, p.team), field.halfLength - field.boxDepth / 2)
  return plan('support', { u: s.sides[p.team] * u, v: (Math.sign(p.v) || 1) * field.halfWidth * 0.3 })
}

// Goal side of an opponent and a step into the line of the pass to him.
function inLane(s, goal, q) {
  const [gu, gv] = unit(goal.u - q.u, goal.v - q.v)
  const [bu, bv] = unit(s.ball.u - q.u, s.ball.v - q.v)
  return { u: q.u + gu * goalSide + bu * ballSide, v: q.v + gv * goalSide + bv * ballSide }
}

// Between the ball and the goal, drawn toward a lone opponent: how far is the
// level's marking.
function cover(s, field, team, threats) {
  const goal = goalOf(s, field, team)
  const at = { u: goal.u + (s.ball.u - goal.u) * 0.55, v: goal.v + (s.ball.v - goal.v) * 0.55 }
  const near = threats.reduce((best, q) => (!best || gap(q, at) < gap(best, at) ? q : best), null)
  if (!near || threats.length > 1) return plan('cover', at)
  // Only a person is shadowed closely, being the one who makes the runs.
  const tight = near.human === null ? 0.25 : levelOf(s, team).mark, to = inLane(s, goal, near)
  return plan('cover', { u: at.u + (to.u - at.u) * tight, v: at.v + (to.v - at.v) * tight })
}

function defend(s, field, p, chaser) {
  const goal = goalOf(s, field, p.team)
  const free = outfield(teamOf(s, p.team)).filter((m) => m.slot !== chaser && m.human === null)
  const threats = outfield(teamOf(s, 1 - p.team))
    .filter((q) => q.slot !== s.owner && q.slot !== s.restart?.taker)
    .sort((a, b) => gap(a, goal) - gap(b, goal))
  const rank = free.findIndex((m) => m.slot === p.slot)
  const mark = threats[rank - 1]
  if (rank <= 0 || !mark) return cover(s, field, p.team, threats)
  const [u, v] = unit(goal.u - mark.u, goal.v - mark.v)
  return plan('mark', { u: mark.u + u * 1.5, v: mark.v + v * 1.5 })
}

/** The two nearest stand between a close free kick and their goal. */
function wall(s, field, p) {
  const { kind, team, u, v } = s.restart
  const goal = goalOf(s, field, p.team), spot = { u, v }
  if (kind !== 'freekick' || team === p.team || gap(spot, goal) > field.length * 0.45) return null
  // Whoever is already in it stays, however close others come.
  const far = (m) => gap(m, spot) - (m.think?.job === 'wall' ? 100 : 0)
  const builders = outfield(teamOf(s, p.team))
    .filter((m) => m.human === null)
    .sort((a, b) => far(a) - far(b) || a.slot - b.slot)
    .slice(0, 2)
    .sort((a, b) => a.slot - b.slot)
  const place = builders.findIndex((m) => m.slot === p.slot)
  if (place < 0) return null
  const [du, dv] = unit(goal.u - u, goal.v - v)
  const off = field.gap + 0.3, side = (place - 0.5) * 0.9
  return plan('wall', { u: u + du * off - dv * side, v: v + dv * off + du * side })
}

// Stand off a team mate's person who has the ball.
function polite(s, p, chosen) {
  const owner = s.players[s.owner]
  if (!owner || owner.team !== p.team || owner.human === null) return chosen
  if (gap(chosen, s.ball) >= courtesy) return chosen
  const [u, v] = unit(chosen.u - s.ball.u, chosen.v - s.ball.v, [-s.sides[p.team], 0])
  return { ...chosen, u: s.ball.u + u * courtesy, v: s.ball.v + v * courtesy }
}

/** A fresh plan for a CPU outfield player without the ball. */
export function choose(s, field, p) {
  const chaser = presser(s, field, p.team)
  if (chaser === p.slot) return plan('press', intercept(s, field, p))
  const built = s.phase === 'restart' && wall(s, field, p)
  if (built) return built
  if (possessor(s) !== p.team) return defend(s, field, p, chaser)
  const carrier = s.phase === 'restart' ? s.restart.taker : s.owner
  const from = s.players[carrier] ?? s.ball
  return polite(s, p, attack(s, field, p, { u: from.u, v: from.v }, carrier))
}

/** How fast to run for a plan. */
export function paceFor(p, chosen) {
  // A wall has to be up before the kick.
  if (chosen.job === 'press' || chosen.job === 'wall') return SPEED.sprint
  if (chosen.job === 'spot') return SPEED.jog
  return gap(p, chosen) > 4 ? SPEED.sprint : SPEED.jog
}

/** Where the presser heads this tick: at the ball itself once close. */
export function chase(s, field, p) {
  const owner = s.players[s.owner]
  if (gap(p, s.ball) < REACH.tackle) return { u: s.ball.u, v: s.ball.v }
  const at = intercept(s, field, p)
  if (!owner || owner.human === null) return at
  // Against a person he comes round goal side, to be in the way of the shot.
  const goal = goalOf(s, field, p.team), [u, v] = unit(goal.u - at.u, goal.v - at.v)
  const depth = Math.min(1, gap(p, at) / 4) * goalSideRun * levelOf(s, p.team).mark
  return { u: at.u + u * depth, v: at.v + v * depth }
}
