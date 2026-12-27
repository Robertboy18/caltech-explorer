// The match camera (spec section 7): fixed yaw facing my attacking direction,
// behind and above a focus between me and the ball. A spectator watches from
// the side. main.js owns the field of view.
import { yawFromFace } from '../match/court.js'
import { toPitch, toWorld } from '../soccer.js'

// Behind and above the focus, high enough to see over my own figure to the ball,
// looking far enough beyond it that the far goal is clear of the scoreboard.
const behind = 8, above = 13.5, ahead = 5
// How much of the focus is the ball, and how quickly the camera follows.
const share = 0.35, damping = 5
// A tall screen stands off by 1 / aspect, up to this.
const tallest = 1.6
// The ball this far behind me pulls the camera back, up to reach metres.
const slack = 4, pull = 0.8, reach = 8
// The pull back is in this proportion to it, however near the camera stands.
const pulled = 11
// How near the side of the screen the ball may push me, and how near the
// bottom, 1 being the edge.
const margin = 0.8, floor = 0.72
// The focus moving further than this at once is a new place, not a pan.
const jump = 30
// From the side: how far past the touchline, how steep, and how much of the
// ball's place the focus takes.
const wing = 8, steep = 0.65, along = 0.7, across = 0.3
// The camera never comes closer to the ground than this.
const clearance = 2

const tall = (aspect) => Math.min(tallest, Math.max(1, 1 / aspect || 1))

/** The yaw this camera looks along, or null if it cannot show the view. */
function heading(view) {
  // Someone taking a place keeps their own view until they are in it.
  if (!view?.court || view.phase === 'lobby' || view.pending) return null
  const me = view.players?.[view.me]
  const { pitch } = view.court
  return me ? yawFromFace(pitch, view.sides[me.team], 0) : yawFromFace(pitch, 0, -1)
}

/** Where the camera wants to be for this view: focus, distance and height. */
function wanted(view, yaw, cam, p) {
  const { aspect } = cam
  const { court, ball } = view
  const me = view.players[view.me]
  if (!me) {
    const [x, z] = toWorld(court.pitch, ball.u * along, ball.v * across)
    const back = (court.halfWidth + wing) * tall(aspect)
    return { x, z, yaw, back, up: back * steep }
  }
  const [u, v] = toPitch(court.pitch, p.x, p.z)
  const trailing = (u - ball.u) * view.sides[me.team]
  const extra = Math.max(0, Math.min(reach, (trailing - slack) * pull))
  const far = tall(aspect) * (1 + extra / pulled)
  const back = behind * far, up = above * far
  // Half the width of the court the screen shows about where I am.
  const half = Math.hypot(back, up) * Math.tan((cam.fov * Math.PI) / 360) * aspect
  const aside = Math.max(-half * margin, Math.min(half * margin, (ball.v - v) * share))
  // A ball far ahead must not carry the view off me: how steeply the lowest
  // part of the screen looks down sets how near the camera I may be left.
  const tilt = Math.atan2(up, back + ahead)
  const low = tilt + Math.atan(floor * Math.tan((cam.fov * Math.PI) / 360))
  const toward = view.sides[me.team]
  const lead = Math.min(back - up / Math.tan(low), (ball.u - u) * share * toward)
  const [x, z] = toWorld(court.pitch, u + lead * toward, v + aside)
  return { x, z, yaw, back, up }
}

function ease(from, to, dt) {
  if (!from || from.yaw !== to.yaw || Math.hypot(to.x - from.x, to.z - from.z) > jump) return to
  const k = 1 - Math.exp(-damping * dt)
  const mix = (key) => from[key] + (to[key] - from[key]) * k
  return { x: mix('x'), z: mix('z'), yaw: to.yaw, back: mix('back'), up: mix('up') }
}

/** @param {(x:number, z:number)=>number} ground */
export function matchCamera(ground) {
  let eased = null
  return {
    /**
     * The campus yaw the camera looks along, which movement is relative to, or
     * null if this camera cannot show the view.
     * @param {import('./viewState.js').ViewState} view
     * @returns {number|null}
     */
    yaw: heading,
    /**
     * Place the camera. Called only while yaw(view) is not null and the player
     * has not switched back with V.
     * @param {object} cam  three.js PerspectiveCamera
     * @param {import('./viewState.js').ViewState} view
     * @param {number} dt  seconds, for damping
     * @param {{x:number, z:number}} p  the player, fresher than view
     */
    update(cam, view, dt, p) {
      const yaw = heading(view)
      if (yaw === null) return
      eased = ease(eased, wanted(view, yaw, cam, p), dt)
      const { x, z, back, up } = eased
      const level = ground(x, z)
      const cx = x - Math.sin(yaw) * back, cz = z + Math.cos(yaw) * back
      const y = Math.max(level + up, ground(cx, cz) + clearance)
      cam.position.set(cx, y, cz)
      cam.rotation.set(-Math.atan2(y - level, back + ahead), -yaw, 0, 'YXZ')
    },
    /** Forget the damping: the next update starts in place. */
    reset() {
      eased = null
    },
  }
}
