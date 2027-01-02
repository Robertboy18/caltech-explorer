import * as T from 'three'
import {
  advance, ballRadius, centred, contact, kickVelocity, newMatch, outside, resting, steer, strike, toPitch,
  toWorld,
} from './soccer'
import { pitches } from '../world/athletics/pitches'

const fields = ['North Field', 'South Field']
const grid = 1000 / 60
// How close a ball has to be to kick it: any side of the body, or further ahead.
const kickReach = 1.3, frontReach = 2.2
// Dribbled this recently, a ball further ahead can still be struck. A room
// believes less, because the pose it holds is a little behind the player.
const recall = 1500, dribbleReach = 3.4, sharedReach = 2.6
const standing = { x: 0, z: 0 }
// A press this long before the ball arrives still counts.
const early = 250
// Contact waits this long after a touch. A deliberate kick waits longer, so a
// slow ball sent back through the kicker's own legs gets clear of them.
const nudge = 150, cleared = 300
// A solo ball left out of play, with nobody this close, comes back.
const lostAfter = 8000, lostRange = 15
// How long to wait for the room to agree to a touch.
const patience = 1500
const limit = (v, most, least = -most) => Math.max(least, Math.min(most, v))

/** A patched ball, a little larger than the sim's so it can be seen. */
export function ballMesh() {
  const geometry = new T.IcosahedronGeometry(ballRadius + 0.01, 3)
  const at = geometry.attributes.position
  // Dark patches around the twelve corners of an icosahedron.
  const corners = new T.IcosahedronGeometry(1).attributes.position
  const patches = Array.from({ length: corners.count },
    (_, i) => new T.Vector3().fromBufferAttribute(corners, i).normalize())
  const colors = new Float32Array(at.count * 3)
  const face = new T.Vector3(), corner = new T.Vector3()
  for (let i = 0; i < at.count; i += 3) {
    face.set(0, 0, 0)
    for (let j = 0; j < 3; j++) face.add(corner.fromBufferAttribute(at, i + j))
    face.normalize()
    const shade = patches.some((p) => p.dot(face) > 0.935) ? 0.012 : 0.85
    colors.fill(shade, i * 3, i * 3 + 9)
  }
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  return new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true }))
}

const shadow = () => new T.Mesh(
  new T.CircleGeometry(0.22, 20).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false }),
)

// The player's own body hides a ball at their feet. Draw a faint one only where
// something is in front of it.
const ghost = (ball) => {
  const mesh = new T.Mesh(ball.geometry, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.25, depthWrite: false, depthFunc: T.GreaterDepth,
  }))
  mesh.renderOrder = 10
  mesh.visible = false
  ball.add(mesh)
  return mesh
}

/**
 * The balls on the pitches as this screen shows and plays them.
 * @param {T.Scene} scene
 * @param {(x:number,z:number)=>number} ground
 * @param {{show(text:string|null):void, goal?(text:string|null):void}} board
 * @param {()=>({now:number,balls?:object[],send(m:object):void}|undefined)} room
 * @param {(move:{vx:number,vz:number,vy:number})=>void} [kicked] after a kick or pass
 */
export function soccerPlay(scene, ground, board, room, kicked = () => {}) {
  let shared = false, now = 0, time = 0, link, pending = null, trapping = false, pace = standing
  // The pitch a match has taken over, and whether that has yet to be drawn.
  let hidden = null, changed = false
  const axis = new T.Vector3()
  const balls = newMatch().map((ball, i) => {
    const mesh = ballMesh(), shade = shadow()
    mesh.name = 'soccer ball ' + i
    scene.add(mesh, shade)
    return { i, ball, source: null, sent: 0, sentAt: 0, free: -Infinity, held: -Infinity, lost: null,
      fix: [0, 0, 0], mesh, shade, hint: ghost(mesh) }
  })
  const where = (b) => {
    const [x, z] = toWorld(b.pitch, b.u, b.v)
    return [x, b.h, z]
  }

  // Take a new state, easing over any difference so nothing visibly jumps.
  function adopt(o, next) {
    const a = where(o.ball), b = where(next)
    o.fix = Math.hypot(a[0] - b[0], a[2] - b[2]) > 8 ? [0, 0, 0] : o.fix.map((f, k) => f + a[k] - b[k])
    o.ball = next
  }

  function sync() {
    link = room()
    if (!!link?.balls !== shared) {
      shared = !!link?.balls
      // A room keeps its own clock. Carry the ball across without replaying.
      const t = Math.floor((shared ? link.now : now) / grid) * grid
      for (const o of balls) {
        o.ball = { ...o.ball, t, hold: 0 }
        o.source = null
        o.sent = 0
        o.lost = null
        o.held = -Infinity
      }
    }
    time = shared ? link.now : now
    for (const o of balls) {
      if (shared) {
        const source = link.balls[o.i]
        // Ignore rulings made before the room could have heard our touch.
        if (source !== o.source && !(o.sent && source.t < o.sentAt - 100)) {
          o.source = source
          o.sent = 0
          adopt(o, advance(source, time))
        } else if (o.sent && now - o.sent > patience) {
          o.sent = 0
          adopt(o, advance(o.source, time))
        }
      }
      o.ball = advance(o.ball, time)
    }
  }

  function touch(o, { vx, vz, vy }, wait) {
    const move = { vx: limit(vx, 25), vz: limit(vz, 25), vy: limit(vy, 8, 0) }
    o.ball = strike(o.ball, move)
    // The ball leaves through the player's own feet before they can meet it again.
    o.free = now + wait
    if (!shared) return
    link.send({ type: 'ball', pitch: o.i, ...move })
    o.sent = now || 1
    o.sentAt = time
  }

  const away = (o, p) => {
    const [x, , z] = where(o.ball)
    return Math.hypot(x - p.x, z - p.z)
  }
  function within(o, p) {
    const [x, , z] = where(o.ball)
    const gap = Math.hypot(x - p.x, z - p.z)
    if (gap < kickReach) return true
    // The cosine of the angle between the ball and the way the player faces.
    const facing = ((x - p.x) * Math.sin(p.yaw) - (z - p.z) * Math.cos(p.yaw)) / gap
    const dribbled = now - o.held < recall
    return facing > 0.5 && gap < (dribbled ? (shared ? sharedReach : dribbleReach) : frontReach)
  }
  const free = () => balls.filter((o) => o.i !== hidden)
  const inReach = (p) => free().find((o) => !o.ball.hold && o.ball.h < 1.2 && within(o, p))

  // A touch from the body: run into it, or keep hold of it round a turn.
  function dribble(o, p, velocity) {
    const met = contact(o.ball, p, velocity, trapping) ??
      (now - o.held < recall ? steer(o.ball, p, velocity) : undefined)
    if (!met) return
    touch(o, met, nudge)
    o.held = now
  }

  function strikeNow(o, move) {
    pending = null
    o.held = -Infinity
    touch(o, move, cleared)
    kicked(move)
  }

  function retrieve(o, p) {
    const { ball } = o
    if (ball.hold || !resting(ball) || !outside(ball) || away(o, p) < lostRange) o.lost = null
    else if (now - (o.lost ??= now) >= lostAfter) {
      o.ball = centred(ball)
      o.lost = null
    }
  }

  return {
    /** @returns whether anything moved and needs drawing */
    tick(t, p, velocity, dt, active) {
      now = t
      sync()
      // Faster than anyone runs is a jump to a new place.
      const running = Math.hypot(velocity.x, velocity.z) < 15
      pace = running ? velocity : standing
      // Before contact, so a ball arriving at a waiting kick is not trapped first.
      if (pending && (!active || now > pending.until)) pending = null
      const arrived = pending && inReach(p)
      if (arrived) strikeNow(arrived, pending.make(pace))
      let moved = changed, near = null
      changed = false
      for (const o of free()) {
        if (active && running && now >= o.free) dribble(o, p, velocity)
        if (!shared) retrieve(o, p)
        const keep = Math.exp(-12 * dt)
        o.fix = o.fix.map((f) => (Math.abs(f) < 0.005 ? 0 : f * keep))
        const at = where(o.ball)
        const x = at[0] + o.fix[0], z = at[2] + o.fix[2], level = ground(x, z)
        const y = level + at[1] + o.fix[1]
        const { position } = o.mesh
        const dx = x - position.x, dz = z - position.z, far = Math.hypot(dx, dz)
        if (far > 1e-4 || Math.abs(y - position.y) > 1e-4) {
          // Roll the way it travels, but not across a jump to a new place.
          if (far > 1e-4 && far < 2) o.mesh.rotateOnWorldAxis(axis.set(dz / far, 0, -dx / far), far / ballRadius)
          position.set(x, y, z)
          o.shade.position.set(x, level + 0.015, z)
          o.shade.scale.setScalar(limit(1 - (at[1] - ballRadius) * 0.15, 1, 0.45))
          moved = true
        }
        const marked = active && Math.hypot(x - p.x, z - p.z) < 12
        if (o.hint.visible !== marked) {
          o.hint.visible = marked
          moved = true
        }
        const [u, v] = toPitch(o.i, p.x, p.z)
        const [, , , length, width] = pitches[o.i]
        if (Math.abs(u) < length / 2 + 15 && Math.abs(v) < width / 2 + 15) near = o
      }
      const tally = near && `${fields[near.i]} · ${near.ball.score.join(' – ')}`
      board.show(near && `${near.ball.hold ? 'Goal! ' : ''}${tally}`)
      board.goal?.(near?.ball.hold ? tally : null)
      return moved
    },
    /** The kick offered to a player standing at the ball. */
    offer(p, hard = () => false) {
      const o = inReach(p)
      return o && ['Kick the ball', () => {
        // A room may have been joined since the last frame was drawn.
        sync()
        strikeNow(o, kickVelocity(p.yaw, p.pitch, hard()))
      }]
    },
    /**
     * Kick the ball in reach, or keep the press for the one about to arrive.
     * @param {(velocity:{x:number,z:number}) => {vx:number,vz:number,vy:number}} make asked
     *   when it is struck, with how the player is moving
     * @returns whether it was struck at once
     */
    kick(p, make) {
      sync()
      const o = inReach(p)
      if (o) strikeNow(o, make(pace))
      else pending = { make, until: now + early }
      return !!o
    },
    cancel() {
      pending = null
      trapping = false
    },
    /** While a kick is being charged, a ball that arrives is stopped. */
    trap(on) {
      trapping = on
    },
    /** How far the closest ball in play is from the player, in metres. */
    nearest: (p) => Math.min(...free().filter(o => !o.ball.hold).map(o => away(o, p))),
    /**
     * Put one pitch's ball away while a match is played there, with its
     * contact, kick offer and scoreboard. null brings it back.
     * @param {number|null} pitch
     */
    suspend(pitch) {
      if (pitch === hidden) return
      hidden = pitch
      changed = true
      pending = null
      for (const o of balls) o.mesh.visible = o.shade.visible = o.i !== pitch
    },
  }
}
