// What a CPU does to the ball: shoot, pass or dribble with it, and tackle for
// it. Every touch goes through cpuAct, the path people use.
import { FOULS, REACH, SPEED, TIMES, ticks } from './config.js'
import { court, inBox } from './court.js'
import { protection } from './control.js'
import { draw, mayKick } from './edit.js'
import { laneSafe, passSpeedFor } from './kicks.js'
import { offsideBy } from './offside.js'
import { clamp, gap, unit, teamOf, openness, clearAhead, cpuAct, scatter, levelOf } from './cpuSense.js'

// However closed in, it lets go of the ball by now.
const patience = ticks(4)
const pressedAt = 1.2
// How far from any opponent a caller must be to be given it at once.
const unmarked = 3.5
// The soonest it lets go, and how long it settles unless someone is on top of it.
const quickest = ticks(0.28), composed = ticks(0.55), onTop = 1
// A lob needs this much clear grass in front, this far either side.
const liftRoom = 3, liftWidth = 0.9
// A pass along the grass needs this much to get past the nearest feet.
const footRoom = 3, footWidth = 1.1
// A lob is in the air this long. A pass is aimed this far inside the lines, and
// a lob, which rolls on after it lands, this share of the way inside.
const lobFlight = 1.22, passInside = 1, lobInside = 0.3
// The share of the court it shoots from: at once when this close, from
// further only when someone is near enough to stop it getting there.
const close = 0.23, far = 0.33, room = 3
// Inside this share of the court from goal it decides without settling first.
const hurry = 0.42
// Chance per think of a tackle in reach, by the level's tackles.
const eager = [0, 0.2, 0.5]
// How far round a man's side it still goes in: the dot of the way to him with
// the way he faces. A slide, being costlier, only goes in from in front.
const standing = 0.1, sliding = -0.3

/** The corner of the goal it attacks farther from the keeper. */
function aimPoint(s, field, p) {
  const keeper = s.players.find((q) => q.team !== p.team && q.role === 'keeper')
  const side = -Math.sign(keeper.v || p.v || 1)
  return { u: s.sides[p.team] * field.halfLength, v: side * (field.goalHalf - 0.35) }
}

function canShoot(s, field, p, goal, opponents) {
  const d = gap(p, goal)
  if (d > field.length * far) return false
  // With grass ahead he gets closer first.
  if (d > field.length * close && openness(p, opponents) > room) return false
  const along = field.halfLength - s.sides[p.team] * p.u
  // Not from a hopeless angle beside the goal.
  if (along < 0.3 || Math.abs(p.v) - field.goalHalf > along * 2) return false
  return laneSafe(p, goal, opponents.filter((q) => q.role === 'field'), 20)
}

// A lane can look open and still pass within a foot of whoever is closing in.
const openWay = (s, p, mate) =>
  clearAhead(s, p, unit(mate.u - p.u, mate.v - p.v), footRoom, footWidth)

function judge(s, field, p, mate, opponents) {
  const d = gap(p, mate), dir = s.sides[p.team]
  const safe = openWay(s, p, mate) && laneSafe(p, mate, opponents, passSpeedFor(d))
  const score = (safe ? 2 : 0) + ((mate.u - p.u) * dir) / field.halfLength +
    Math.min(openness(mate, opponents), 6) / 3 - d / 40 +
    (mate.human === null ? 0 : 0.5) - (mate.role === 'keeper' ? 2 : 0)
  return { mate, d, safe, score }
}

/** Whether a passer can see that a mate is offside: the near ones fool him. */
const seenOffside = (s, p, mate) => s.opts.offside && offsideBy(s, mate) > levelOf(s, p.team).judge

/** The mates worth passing to, best first. */
export function options(s, field, p) {
  const opponents = teamOf(s, 1 - p.team)
  return teamOf(s, p.team)
    .filter((m) => m.slot !== p.slot && !seenOffside(s, p, m))
    .map((m) => judge(s, field, p, m, opponents))
    .sort((a, b) => Number(b.safe) - Number(a.safe) || b.score - a.score)
}

/** Strike toward a point, leading a runner, with the level's noise. */
export function kickAt(s, slot, kind, to, power = 0.5) {
  const p = s.players[slot]
  const lead = kind === 'shot' ? 0 : kind === 'lob' ? lobFlight : gap(p, to) / passSpeedFor(gap(p, to))
  const field = court(s.pitch, s.format)
  const room = (half) => half - (kind === 'lob' ? lobInside * half : passInside)
  const within = (at, half) => (kind === 'shot' ? at : clamp(at, -room(half), room(half)))
  const u = within(to.u + (to.du ?? 0) * lead, field.halfLength)
  const v = within(to.v + (to.dv ?? 0) * lead, field.halfWidth)
  const aim = unit(u - p.u, v - p.v, [p.fu, p.fv])
  // Thrown from the hands it starts over their feet; from the grass it needs room.
  if (kind === 'lob' && !s.hands && !clearAhead(s, p, aim, liftRoom, liftWidth)) return s
  const [turned, next] = scatter(s, aim, p.team, kind === 'shot' ? 0.4 : 1)
  const struck = cpuAct(next, slot, kind, turned, power)
  const risky = struck.ball !== next.ball && ownGoalward(struck.ball, field, -s.sides[p.team])
  return struck === next || risky ? s : struck
}

// Whether a ball struck close to its own goal is heading for the mouth of it.
function ownGoalward(ball, field, own) {
  const toward = own * ball.du, left = field.halfLength - own * ball.u
  if (toward <= 0 || left > 2 * field.boxDepth) return false
  return Math.abs(ball.v + ball.dv * (left / toward)) < field.goalHalf + 1
}

const shoot = (s, field, p, goal) =>
  kickAt(s, p.slot, 'shot', goal, clamp(0.65 + (0.25 * gap(p, goal)) / (field.length * far), 0.65, 0.9))

// Under pressure with no safe pass: over the top, or away from its own goal,
// else keep it and turn (dribble).
function escape(s, field, p, choices) {
  const opponents = teamOf(s, 1 - p.team)
  for (const c of choices) {
    if (c.d <= 8 || openness(c.mate, opponents) <= 3) continue
    const lofted = kickAt(s, p.slot, 'lob', c.mate)
    if (lofted !== s) return lofted
  }
  if (p.u * s.sides[p.team] > -field.halfLength / 3) return s
  return kickAt(s, p.slot, 'lob', { u: s.sides[p.team] * field.halfLength, v: p.v })
}

// It has had it too long: to the best mate by whatever way is open.
function offload(s, p, best) {
  const out = kickAt(s, p.slot, best.safe ? 'pass' : 'lob', best.mate)
  return out !== s ? out : kickAt(s, p.slot, 'pass', best.mate)
}

function decide(s, field, p) {
  const opponents = teamOf(s, 1 - p.team)
  const goal = aimPoint(s, field, p)
  if (canShoot(s, field, p, goal, opponents)) return shoot(s, field, p, goal)
  const choices = options(s, field, p)
  const best = choices[0]
  const near = openness(p, opponents)
  const own = (near < pressedAt ? 0 : 2) + Math.min(near, 6) / 3
  if (best?.safe && (near < pressedAt || best.score > own + 1)) return kickAt(s, p.slot, 'pass', best.mate)
  if (s.tick - s.ownedAt > patience) return best ? offload(s, p, best) : shoot(s, field, p, goal)
  return near < pressedAt ? escape(s, field, p, choices) : s
}

/** The outfield CPU with the ball makes up its mind. */
export function carrier(s, field) {
  const p = s.players[s.owner]
  if (!p || p.human !== null || p.role !== 'field' || !mayKick(s, p.slot)) return s
  const held = s.tick - s.ownedAt
  const reaction = Math.max(quickest, levelOf(s, p.team).reaction)
  const opponents = teamOf(s, 1 - p.team)
  const near = openness(p, opponents)
  const called = teamOf(s, p.team).find((m) =>
    m.human !== null && m !== p && s.tick < m.callUntil && !seenOffside(s, p, m))
  if (called && held >= ticks(0.08)) {
    // A marked caller, or a narrow way through, only hands it to the other side.
    const on = openness(called, opponents) > unmarked && openWay(s, p, called) &&
      laneSafe(p, called, opponents, passSpeedFor(gap(p, called)))
    if (on) return kickAt(s, p.slot, 'pass', called)
    // Hold on for the lane to clear rather than hoisting it at them.
    if (near >= onTop && held <= patience) return s
  }
  // Near goal there is no time to settle.
  const shooting = gap(p, { u: s.sides[p.team] * field.halfLength, v: 0 }) < field.length * hurry
  const wait = near < onTop || shooting ? reaction : Math.max(reaction, composed)
  const due = held === wait || (held > wait && (s.tick + p.slot) % TIMES.think === 0)
  return due ? decide(s, field, p) : s
}

/** Where a carrier runs: at goal, veering from whoever is nearest ahead. */
export function dribble(s, field, p) {
  const dir = s.sides[p.team]
  let [u, v] = unit(dir * field.halfLength - p.u, -p.v * 0.6)
  const opponents = teamOf(s, 1 - p.team)
  const ahead = opponents.filter((q) => (q.u - p.u) * u + (q.v - p.v) * v > 0)
  const near = ahead.reduce((best, q) => (!best || gap(p, q) < gap(p, best) ? q : best), null)
  if (near && gap(p, near) < 4) {
    const [au, av] = unit(p.u - near.u, p.v - near.v)
    const weight = (1.6 * (4 - gap(p, near))) / 4
    ;[u, v] = unit(u + au * weight, v + av * weight)
  }
  if (Math.abs(p.v) > field.halfWidth - 2 && v * p.v > 0) v = -v
  // A sharp turn at speed would leave the ball behind.
  const turning = p.du * u + p.dv * v < 0
  const speed = turning ? 4 : openness(p, opponents) > 3 ? SPEED.carry : SPEED.jog
  return { at: { job: 'carry', u: p.u + u * 3, v: p.v + v * 3 }, speed }
}

// From in front or the side, never into a back.
function fair(p, target, most) {
  const [u, v] = unit(target.u - p.u, target.v - p.v)
  return u * target.fu + v * target.fv < most
}

/** How far a lunge along aim travels before it is within reach of a point. */
function until(p, [u, v], to, reach) {
  const along = (to.u - p.u) * u + (to.v - p.v) * v
  const aside = Math.abs((to.u - p.u) * v - (to.v - p.v) * u)
  if (aside > reach) return Infinity
  const t = along - Math.sqrt(reach ** 2 - aside ** 2)
  return along < 0 && gap(p, to) > reach ? Infinity : Math.max(0, t)
}

/**
 * Going in though the body would get there before the foot: only the clumsy
 * do, and never from behind or in their own box.
 */
function reckless(s, p, target, [u, v]) {
  const [slip, next] = draw(s)
  const own = inBox(court(s.pitch, s.format), -s.sides[p.team], p.u, p.v)
  const behind = u * target.fu + v * target.fv >= FOULS.behind
  // One already booked takes no chances.
  return [!own && !behind && !p.yellow && slip < levelOf(s, p.team).clumsy, next]
}

function challenge(s, p, target) {
  if (s.tick < p.tackleCool || s.tick < p.stun || (p.lunge && s.tick < p.lunge.until)) return s
  // No use going in for a ball that cannot yet be won.
  if (s.tick - s.ownedAt < protection(s, target, p)) return s
  const d = gap(p, s.ball)
  const { tackles } = levelOf(s, p.team)
  const slide = tackles === 2 && d > REACH.tackle && d <= REACH.slide
  if ((d > REACH.tackle && !slide) || !fair(p, target, slide ? sliding : standing)) return s
  let [chance, next] = draw(s)
  if (chance >= (slide ? 0.1 : eager[tackles])) return next
  const aim = unit(s.ball.u - p.u, s.ball.v - p.v, [p.fu, p.fv])
  if (until(p, aim, s.ball, FOULS.foot) > until(p, aim, target, FOULS.contact)) {
    const [anyway, after] = reckless(next, p, target, aim)
    if (!anyway) return after
    next = after
  }
  return cpuAct(next, p.slot, slide ? 'slide' : 'tackle', aim)
}

/** CPU pressers in reach of an opponent's ball may go in for it. */
export function tackles(s) {
  if (s.phase !== 'live' || s.hands || s.owner < 0) return s
  const target = s.players[s.owner]
  return s.players.reduce((now, p) => {
    const due = (now.tick + p.slot) % TIMES.think === 0
    const after = p.human === null && p.team !== target.team && p.think?.job === 'press' &&
      levelOf(now, p.team).tackles > 0
    return due && after && now.owner === target.slot ? challenge(now, p, target) : now
  }, s)
}
