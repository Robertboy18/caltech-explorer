// The penalty shootout that settles a draw which needs a winner: five kicks
// each, ended as soon as one side cannot be caught, then sudden death. Each
// side shoots at the goal it attacks, so the keepers stay at home.
//
//   state.shootout  {taken: [[scored, ...], [scored, ...]], kick: null|{team,
//                   slot, tick}}, kick being the one in flight
//
// A kick is a 'penalty' restart marked shootout, then 'live' while the ball is
// in flight: only the other keeper may touch it, and there is no rebound. Its
// outcome is shown in phase 'shootout'. Nothing here counts toward score.
import { SHOOTOUT, TIMES } from './config.js'
import { court } from './court.js'
import { emit } from './edit.js'
import { crossing, isGoal } from './lines.js'
import { setRestart, struck } from './restarts.js'
import { halt } from './stoppage.js'

// Past this, a ball this slow or going back cannot score.
const underway = 10, spent = 0.5

const goals = (taken) => taken.filter(Boolean).length

/** The side that has won it, else -1. */
export function winnerOf([first, second]) {
  const a = goals(first), b = goals(second), na = first.length, nb = second.length
  if (na <= SHOOTOUT && nb <= SHOOTOUT) {
    if (a > b + (SHOOTOUT - nb)) return 0
    if (b > a + (SHOOTOUT - na)) return 1
  }
  return na >= SHOOTOUT && na === nb && a !== b ? Number(b > a) : -1
}

/** Leave extra time for the kicks. Sin bins are over with the play. */
export function startShootout(s) {
  const halted = halt(s, 'shootout', TIMES.shootoutStart)
  const players = halted.players.map((p) => ({ ...p, bin: 0, offUntil: 0, stun: 0 }))
  const ball = { ...halted.ball, u: 0, v: 0, du: 0, dv: 0, dh: 0 }
  return { ...halted, players, ball, shootout: { taken: [[], []], kick: null } }
}

function nextKick(s) {
  const [first, second] = s.shootout.taken
  const team = first.length > second.length ? 1 : 0
  const field = court(s.pitch, s.format)
  const u = s.sides[team] * (field.halfLength - field.spot)
  const open = { ...s, shootout: { ...s.shootout, kick: null } }
  return setRestart(open, { kind: 'penalty', team, u, v: 0, shootout: true })
}

/** Whether the kick in flight is in, out, or neither yet. */
function outcome(s, before) {
  const { team, tick } = s.shootout.kick
  const end = s.sides[team], field = court(s.pitch, s.format)
  const out = crossing(field, before, s.ball)
  if (out) return isGoal(field, out) && out.end === end
  const flown = s.tick - tick
  if (s.owner >= 0 || flown >= TIMES.shootoutFlight) return false
  const { du, dv, dh } = s.ball
  return flown > underway && (end * du < -spent || Math.hypot(du, dv, dh) < spent) ? false : null
}

function record(s, scored) {
  const { team, slot } = s.shootout.kick
  const taken = s.shootout.taken.map((kicks, t) => (t === team ? [...kicks, scored] : kicks))
  const next = {
    ...s, phase: 'shootout', until: s.tick + TIMES.shootoutPause, taken: null, epoch: s.epoch + 1,
    shootout: { taken, kick: null },
  }
  return emit(next, scored ? 'goal' : 'whistle', { slot, team })
}

function open(s) {
  // A server restart puts back a kick as something else: take it again.
  if (!s.restart.shootout) return nextKick(s)
  const playing = struck(s)
  if (!playing) return s
  const { slot, team } = playing.taken
  return { ...playing, shootout: { ...s.shootout, kick: { team, slot, tick: s.tick } } }
}

/**
 * The referee's tick once the kicks have begun.
 * @param {import('./state.js').MatchState} s
 * @param {{u:number, v:number, h:number}} before
 */
export function shootoutReferee(s, before) {
  if (s.phase === 'restart') return open(s)
  if (s.phase === 'live') {
    if (!s.shootout.kick) return nextKick(s)
    const scored = outcome(s, before)
    return scored === null ? s : record(s, scored)
  }
  if (s.phase !== 'shootout' || s.tick < s.until) return s
  if (winnerOf(s.shootout.taken) < 0) return nextKick(s)
  return emit(halt(s, 'fulltime', TIMES.fulltime), 'fulltime')
}
