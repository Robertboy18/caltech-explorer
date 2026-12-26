import * as T from 'three'
import { advance, ballRadius, contact, kickVelocity, newMatch, strike, toPitch, toWorld } from './soccer'
import { pitches } from './pitches'

const fields = ['North Field', 'South Field']
const grid = 1000 / 60
const kickReach = 1.3
// How long to wait for the room to agree to a touch.
const patience = 1500
const limit = (v, most, least = -most) => Math.max(least, Math.min(most, v))

function ballMesh() {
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
    vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, depthFunc: T.GreaterDepth,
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
 * @param {{show(text:string|null):void}} board the scoreboard
 * @param {()=>({now:number,balls?:object[],send(m:object):void}|undefined)} room
 */
export function soccerPlay(scene, ground, board, room) {
  let shared = false, now = 0, time = 0, link
  const axis = new T.Vector3()
  const balls = newMatch().map((ball, i) => {
    const mesh = ballMesh(), shade = shadow()
    mesh.name = 'soccer ball ' + i
    scene.add(mesh, shade)
    return { i, ball, source: null, sent: 0, sentAt: 0, touched: -Infinity, fix: [0, 0, 0], mesh, shade, hint: ghost(mesh) }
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

  function touch(o, { vx, vz, vy }) {
    const move = { vx: limit(vx, 25), vz: limit(vz, 25), vy: limit(vy, 8, 0) }
    o.ball = strike(o.ball, move)
    // The ball leaves through the player's own feet before they can meet it again.
    o.touched = now
    if (!shared) return
    link.send({ type: 'ball', pitch: o.i, ...move })
    o.sent = now || 1
    o.sentAt = time
  }

  return {
    /** @returns whether anything moved and needs drawing */
    tick(t, p, velocity, dt, active) {
      now = t
      sync()
      let moved = false, near = null
      for (const o of balls) {
        const running = Math.hypot(velocity.x, velocity.z) < 15
        if (active && running && !(now - o.touched < 150)) {
          const met = contact(o.ball, p, velocity)
          if (met) touch(o, met)
        }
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
      board.show(near && `${near.ball.hold ? 'Goal! ' : ''}${fields[near.i]} · ${near.ball.score.join(' – ')}`)
      return moved
    },
    /** The kick offered to a player standing at the ball. */
    offer(p, hard = () => false) {
      const o = balls.find(({ ball }) => {
        const [x, h, z] = where(ball)
        return !ball.hold && h < 1.2 && Math.hypot(x - p.x, z - p.z) < kickReach
      })
      return o && ['Kick the ball', () => {
        // A room may have been joined since the last frame was drawn.
        sync()
        touch(o, kickVelocity(p.yaw, p.pitch, hard()))
      }]
    },
  }
}
