// What a match on the screen does to how I move: pace, the fixed camera's
// directions, the restart gap, the sin bin, and what there is to walk round.
import { SPEED } from '../match/config.js'
import { FLAGS } from '../match/wire.js'
import { toPitch, toWorld } from '../gameplay/soccer.js'
import { goalBlocks } from './area.js'

export const running = ['countdown', 'restart', 'live', 'goal', 'halftime', 'shootout']
// Metres a second: how fast someone caught in a restart's gap is eased out of
// it, which is faster than they can run back in.
const easedOut = 12
// How far beyond the touchline someone sent off waits.
const benched = 1.2

/** Ease a player who is sitting out to their side of the court. */
function offCourt(who, dt, { court }) {
  const [u, v] = toPitch(court.pitch, who.x, who.z)
  const short = court.halfWidth + benched - Math.abs(v)
  if (short <= 0) return
  const [x, z] = toWorld(court.pitch, u, v + (Math.sign(v) || 1) * Math.min(short, easedOut * dt))
  Object.assign(who, { x, z })
}

/**
 * @param {object} options
 * @param {{x:number, z:number, yaw:number}} options.p  the player
 * @param {Record<string, boolean>} options.keys  held keys by code
 * @param {(mode:number)=>boolean} options.modeIs  0 walk, 1 fly, 2 ride
 * @param {object} options.camera  matchCamera
 * @param {()=>number|null} options.charge  of a held kick
 * @param {object} options.body  matchBody
 * @param {()=>object} options.now  the match as it is: shown (the view I am in,
 *   else null), seen (also one only drawn), host, watching, follow, gone()
 * @param {()=>void} options.stopWatching
 */
export function matchMovement({ p, keys, modeIs, camera, charge, body, now, stopWatching }) {
  const axis = (on, off) => Number(Boolean(keys[on])) - Number(Boolean(keys[off]))

  function ownsCamera() {
    const { shown, host, follow, gone } = now()
    return Boolean(host && shown) && !follow && modeIs(0) && !gone() && camera.yaw(shown) !== null
  }

  function speed(fast) {
    const { shown, watching, gone } = now()
    if (!shown || watching || !modeIs(0) || !running.includes(shown.phase) || shown.paused === 'away')
      return null
    // With the menu up, the player stands, until they have gone off to do
    // something else.
    if (shown.paused === 'menu') return gone() ? null : 0
    const mine = shown.players[shown.me]
    if (!mine) return null
    if (mine.lunge) return SPEED.sprint
    let pace = fast ? (shown.owner === shown.me ? SPEED.carry : SPEED.sprint) : SPEED.jog
    if (charge() !== null) pace *= SPEED.charging
    if (mine.flags & FLAGS.stunned) pace *= SPEED.stunned
    return pace
  }

  // Under the match camera the arrows move as well. A diagonal is no faster than
  // straight ahead: the sim takes the ball from anyone quicker than a sprint.
  function steer(f, s) {
    const { shown, watching } = now()
    // A watcher who sets off has finished watching.
    if (watching && (f || s)) stopWatching()
    if (speed(false) === null) return [f, s]
    const framed = ownsCamera()
    if (framed) {
      f += axis('ArrowUp', 'ArrowDown')
      s += axis('ArrowRight', 'ArrowLeft')
    }
    ;[f, s] = body.steer(shown, f, s, framed ? camera.yaw(shown) : p.yaw, framed && !shown.paused)
    const over = Math.hypot(f, s)
    return over > 1 ? [f / over, s / over] : [f, s]
  }

  // With the camera fixed, running is what turns the player.
  function face(dx, dz) {
    if ((dx || dz) && ownsCamera() && !now().shown.paused) p.yaw = Math.atan2(dx, -dz)
  }

  return {
    ownsCamera,
    speed,
    steer,
    face,
    /**
     * The room my walk keeps from others: none while I lunge, which must reach
     * the man it is aimed at, else undefined for the usual.
     */
    elbow() {
      const { shown, watching } = now()
      return !watching && shown?.players[shown.me]?.lunge ? 0 : undefined
    },
    /** The campus yaw movement is relative to under the match camera, else null. */
    moveYaw: () => (ownsCamera() ? camera.yaw(now().shown) : null),
    /**
     * Hold the player out of the gap at a restart that is not theirs, or on the
     * spot when it is, and off the court while in the sin bin. `dt` is in
     * seconds.
     */
    constrain(who, dt = 1 / 60) {
      const { shown, host, watching, gone } = now()
      if (!shown || watching || shown.paused || gone() || !running.includes(shown.phase)) return
      if (shown.players[shown.me]?.flags & FLAGS.off) return offCourt(who, dt, shown)
      if (shown.phase !== 'restart') return
      const [u, v] = toPitch(shown.court.pitch, who.x, who.z)
      const [cu, cv] = host.constrain(u, v)
      if (cu === u && cv === v) return
      // A taker stays on the spot; anyone else is not thrown across the court.
      const far = Math.hypot(cu - u, cv - v)
      const share = shown.restart?.mine ? 1 : Math.min(1, (easedOut * dt) / far)
      const [x, z] = toWorld(shown.court.pitch, u + (cu - u) * share, v + (cv - v) * share)
      Object.assign(who, { x, z })
    },
    /** The CPU players, for walking round. */
    people() {
      const { seen } = now()
      if (!seen) return []
      return seen.players.filter((q) => q.human === null && !(q.flags & FLAGS.off)).map((q) => {
        const [x, z] = toWorld(seen.court.pitch, q.u, q.v)
        return { x, z }
      })
    },
    blocks(x, z) {
      const { seen } = now()
      return Boolean(seen) && goalBlocks(seen.court, x, z)
    },
  }
}
