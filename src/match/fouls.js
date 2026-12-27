// Contact rules: only a tackle or a slide can foul, so shoulders are legal, and
// team mates cannot foul each other. Run after movement and before possession,
// so that a foot on the ball is seen before the ball is knocked away.
//
// What it leaves for others:
//   players[i].lunge.clean  the lunge reached the ball first
//   players[i].lunge.hit    used up: it can win or foul nothing more
//   state.foul    {offender, fouled, team, u, v}, team being the fouled side,
//                 for the referee to rule on this tick (rulings.js)
//   state.pending [{slot, card, by?}], shown at the next stoppage (cards.js)
import { FOULS, REACH, TIMES } from './config.js'
import { emit, setPlayer } from './edit.js'

// Ball and body this level with each other count as the ball first.
const tie = 0.1
// A lunge runs into those within 60 degrees of its way, not those beside it.
const ahead = 0.5

const apart = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)

const going = (s, p) => Boolean(p.lunge) && !p.lunge.hit && s.tick <= p.lunge.until && s.tick >= p.offUntil

/** Whether a lunge is heading at a point. */
function into(p, q) {
  const d = apart(p, q)
  return d < 1e-6 || ((q.u - p.u) * p.lunge.fu + (q.v - p.v) * p.lunge.fv) / d >= ahead
}

/** A player as the tackler saw them, which in a room is a moment ago. */
function seenBy(p, q) {
  const shift = p.lunge.shift?.[q.slot]
  return shift ? { ...q, u: q.u + shift[0], v: q.v + shift[1] } : q
}

/** The nearest opponent the lunge has reached. */
function met(s, p) {
  let found = null
  for (const other of s.players) {
    const q = seenBy(p, other)
    if (q.team === p.team || s.tick < q.offUntil || apart(p, q) > FOULS.contact || !into(p, q)) continue
    if (!found || apart(p, q) < apart(p, found)) found = q
  }
  return found
}

/** Both going for it, neither there yet: nobody's foul. */
const fiftyFifty = (s, p, q) => going(s, q) && !q.lunge.clean && !p.lunge.clean && into(q, p)

/**
 * The card a foul earns. Only going through the man from behind is booked.
 * @returns {null|'yellow'|'red'}
 */
function cardFor({ lunge }, victim, toBall) {
  if (lunge.clean || lunge.fu * victim.fu + lunge.fv * victim.fv < FOULS.behind) return null
  return lunge.kind === 'slide' && lunge.sprint && toBall > FOULS.reckless ? 'red' : 'yellow'
}

function fouled(s, p, victim, toBall) {
  const slide = p.lunge.kind === 'slide'
  const card = cardFor(p, victim, toBall)
  // Both go down, longer after a slide, and the ball runs loose, unless it is
  // in a keeper's hands.
  const until = s.tick + (slide ? TIMES.stun : TIMES.stumble)
  let next = setPlayer(s, p.slot, { lunge: { ...p.lunge, hit: true }, stun: until })
  if (!(s.hands && s.owner === victim.slot)) next = setPlayer(next, victim.slot, { stun: until })
  const { u, v } = victim
  next = { ...next, foul: { offender: p.slot, fouled: victim.slot, team: victim.team, u, v } }
  const booked = { slot: p.slot, card, ...(p.human !== null && { by: p.human }) }
  if (card) next = { ...next, pending: [...(next.pending ?? []), booked] }
  return emit(next, 'foul', { slot: p.slot, team: p.team, u, v })
}

function contact(s, slot) {
  const p = s.players[slot]
  if (s.foul || !going(s, p)) return s
  const toBall = apart(p, s.ball)
  const victim = met(s, p)
  const low = !s.hands && s.ball.h < REACH.trapHeight
  const onBall = s.owner === slot || (low && toBall <= FOULS.foot)
  if (onBall && (s.owner === slot || !victim || toBall <= apart(p, victim) + tie))
    return p.lunge.clean ? s : setPlayer(s, slot, { lunge: { ...p.lunge, clean: true } })
  if (!victim || (p.lunge.clean && toBall <= FOULS.playing) || fiftyFifty(s, p, victim)) return s
  return fouled(s, p, victim, toBall)
}

/**
 * One tick of contact.
 * @param {import('./state.js').MatchState} s
 * @returns {import('./state.js').MatchState}
 */
export function contacts(s) {
  if (s.phase !== 'live' || s.shootout) return s
  return s.players.reduce((now, p) => contact(now, p.slot), s)
}
