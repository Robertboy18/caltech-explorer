// What a match does to my own figure, which main.js moves and draws: holds it at
// the spot while I take a restart, carries it along a tackle, and poses the
// kick, the lunge and the tumble after a miss.
import { FLAGS } from '../match/wire.js'
import { yawFromFace } from '../match/court.js'

const kickTime = 350
const strikes = ['shot', 'pass', 'lob', 'throw']
// How far the figure tips, radians, forward being positive, and how fast it
// gets there, a second.
const lean = { tackle: 0.5, slide: -1.15, stunned: 0.95 }, tipping = 14, upright = 0.02
// How long a tackle's outcome is said, in ticks.
const saidFor = 66

const mine = (view) => view.players[view.me]

function tipFor(me) {
  if (me?.flags & FLAGS.stunned) return lean.stunned
  return me?.lunge ? lean[me.lunge.kind] : 0
}

/** What came of the lunge that has just ended. */
function outcome(view, kind) {
  const began = view.events.findLast((e) => e.slot === view.me && e.kind === kind)?.n ?? 0
  const won = view.events.some((e) => e.n > began && e.slot === view.me && e.kind === 'steal')
  if (won) return 'You won the ball'
  return kind === 'slide' ? 'Missed: getting up' : 'Missed tackle'
}

/** @param {{yaw:number, kick?:number, tilt?:number}} p  the player */
export function matchBody(p) {
  // The swinging leg; the lean; the lunge under way and what was said of it.
  let swung = null, heard = Infinity, tip = 0, going = null, said = null
  // The restart I am taking, and whether keys from before it are still down.
  let taking = '', stale = false

  // My own leg swings when the sim says I struck the ball.
  function swing(view, now) {
    const newest = view.events.at(-1)?.n ?? 0
    if (view.events.some((e) => e.n > heard && e.slot === view.me && strikes.includes(e.kind))) swung = now
    heard = newest
    if (swung === null) return
    const t = (now - swung) / kickTime
    p.kick = t < 1 ? t : undefined
    if (t >= 1) swung = null
  }

  function tipped(view, dt) {
    const target = tipFor(mine(view))
    tip += (target - tip) * (1 - Math.exp(-tipping * dt))
    if (!target && Math.abs(tip) < upright) tip = 0
    if (tip) p.tilt = tip
    else if (p.tilt !== undefined) p.tilt = undefined
  }

  function cue(view) {
    const me = mine(view)
    if (me?.lunge) going = me.lunge.kind
    else if (going) {
      said = { text: outcome(view, going), until: view.tick + saidFor }
      going = null
    }
    if (me && me.flags & FLAGS.calling) return 'Calling for the ball'
    return said && view.tick < said.until ? said.text : ''
  }

  /** Forget the match before: its events, poses and words. */
  function reset() {
    if (swung !== null) p.kick = undefined
    if (tip) p.tilt = undefined
    swung = going = said = null
    heard = Infinity
    tip = 0
    taking = ''
    stale = false
  }

  return {
    reset,
    /** Whether the figure is mid-movement, so that it must be drawn again. */
    get moving() {
      return swung !== null || tip !== 0
    },
    /**
     * @param {import('./viewState.js').ViewState} view
     * @param {number} now  ms
     * @param {number} dt  seconds
     * @returns {string} what to say about my tackle or call, else ''
     */
    update(view, now, dt) {
      swing(view, now)
      tipped(view, dt)
      return cue(view)
    },
    /**
     * Forward and sideways input as the match takes it.
     * @param {import('./viewState.js').ViewState} view
     * @param {number} f  @param {number} s
     * @param {number} base  the campus yaw the two are relative to
     * @param {boolean} turns  whether input may turn a player who is held still
     * @returns {[number, number]}
     */
    steer(view, f, s, base, turns) {
      const restart = view.restart?.mine ? `${view.id}:${view.restart.readyAt}` : ''
      // Keys held as the whistle goes would turn the taker out of the court.
      if (restart !== taking) stale = Boolean(f || s)
      taking = restart
      const lunge = mine(view)?.lunge
      if (lunge) {
        const turn = yawFromFace(view.court.pitch, lunge.fu, lunge.fv) - base
        return [Math.cos(turn), Math.sin(turn)]
      }
      if (!taking) return [f, s]
      if (!f && !s) stale = false
      else if (!stale && turns) p.yaw = base + Math.atan2(s, f)
      return [0, 0]
    },
  }
}
