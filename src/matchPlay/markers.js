// What helps you read the play: a ring under everyone on the court, a bright
// one under me, one under whom a pass would find, the gap at a restart, the
// trail of a hard shot, the line an offside was judged by and where my free
// kick or penalty is aimed.
import * as T from 'three'
import { toWorld } from '../gameplay/soccer.js'
import { FLAGS } from '../match/wire.js'
import { TIMES } from '../match/config.js'
import { arc, flat, strip } from './courtMarks.js'
import { newsReader } from './news.js'

const teamColors = [0xff7a12, 0x2f62e0]
const mineColor = 0xffffff, receiverColor = 0x5cffd0
// Ten players, me and the receiver.
const rings = 12
const ringLift = 0.06, gapLift = 0.05, gapWidth = 0.2
// A loose ball faster than this leaves a trail of so many places.
const fast = 15, length = 12, thickness = 0.3, jump = 3

const overlay = (options) => new T.MeshBasicMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
  polygonOffsetUnits: -3, ...options,
})

/** @param {(x:number, z:number)=>number} ground */
export function playerRings(ground) {
  const geometry = new T.RingGeometry(0.42, 0.56, 24).rotateX(-Math.PI / 2)
  const mesh = new T.InstancedMesh(geometry, overlay({ opacity: 0.9 }), rings)
  mesh.name = 'match rings'
  mesh.frustumCulled = false
  const part = new T.Object3D(), color = new T.Color()
  function add(court, p, hue, scale, lift) {
    const [x, z] = toWorld(court.pitch, p.u, p.v)
    part.position.set(x, ground(x, z) + lift, z)
    part.scale.setScalar(scale)
    part.updateMatrix()
    mesh.setMatrixAt(mesh.count, part.matrix)
    mesh.setColorAt(mesh.count++, color.set(hue))
  }
  function draw(view) {
    mesh.count = 0
    const on = view.players.filter((p) => !(p.flags & FLAGS.off))
    for (const p of on) add(view.court, p, teamColors[p.team], 1, ringLift)
    const me = on.find((p) => p.slot === view.me)
    if (me) add(view.court, me, mineColor, 1.45, ringLift + 0.005)
    const mate = on.find((p) => p.slot === view.receiver)
    if (mate) add(view.court, mate, receiverColor, 1.4 + 0.1 * Math.sin(view.tick / 6), ringLift + 0.005)
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
  return { mesh, draw }
}

const gapOf = (court, restart) => (restart.kind === 'kickoff' ? court.circle : court.gap)

/** The ring opponents keep outside at a restart. */
export function restartRing(ground) {
  const mesh = flat('match restart ring', [0, 0, 0, 0, 0, 0, 0, 0, 0], overlay({ opacity: 0.8 }))
  mesh.visible = false
  let built = ''
  function draw({ court, restart }) {
    // A penalty keeps everyone out of the box instead.
    mesh.visible = Boolean(restart) && restart.kind !== 'penalty'
    if (!mesh.visible) return
    const radius = gapOf(court, restart)
    const key = `${court.pitch}/${restart.u}/${restart.v}/${radius}`
    mesh.material.color.set(teamColors[restart.team])
    if (key === built) return
    built = key
    const path = arc(restart.u, restart.v, radius - gapWidth / 2, 0, Math.PI * 2, 64)
    const positions = strip([], court, ground, path, gapWidth, gapLift)
    mesh.geometry.dispose()
    mesh.geometry = new T.BufferGeometry()
    mesh.geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  }
  return { mesh, draw }
}

/** A fading ribbon behind a hard shot. */
export function shotTrail() {
  const geometry = new T.BufferGeometry()
  const positions = new T.Float32BufferAttribute(new Float32Array(length * 6), 3)
  const colors = new Float32Array(length * 8)
  for (let i = 0; i < length * 2; i++)
    colors.set([1, 0.93, 0.6, 0.9 * (1 - Math.floor(i / 2) / (length - 1))], i * 4)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', new T.BufferAttribute(colors, 4))
  geometry.setIndex(Array.from({ length: length - 1 }, (_, i) => {
    const a = i * 2
    return [a, a + 1, a + 2, a + 1, a + 3, a + 2]
  }).flat())
  const mesh = new T.Mesh(geometry, overlay({ vertexColors: true, side: T.DoubleSide }))
  mesh.name = 'match trail'
  mesh.frustumCulled = false
  mesh.visible = false
  // Newest first.
  let places = [], tick = null

  function rebuild() {
    places.forEach((q, i) => {
      const a = places[Math.max(0, i - 1)], b = places[Math.min(places.length - 1, i + 1)]
      const dx = a.x - b.x, dz = a.z - b.z, run = Math.hypot(dx, dz) || 1
      const half = (thickness / 2) * (1 - i / length)
      const nx = (dz / run) * half, nz = (-dx / run) * half
      positions.setXYZ(i * 2, q.x - nx, q.y, q.z - nz)
      positions.setXYZ(i * 2 + 1, q.x + nx, q.y, q.z + nz)
    })
    positions.needsUpdate = true
    geometry.setDrawRange(0, Math.max(0, places.length - 1) * 6)
  }

  /** @param {T.Vector3} at where the ball is drawn */
  function draw(view, at, low) {
    if (view.tick === tick) return
    tick = view.tick
    const { du, dv, dh } = view.ball
    const flying = !low && view.owner < 0 && Math.hypot(du, dv, dh) > fast
    if (low || (places.length && at.distanceTo(places[0]) > jump)) places = []
    places = flying ? [at.clone(), ...places].slice(0, length) : places.slice(0, -1)
    mesh.visible = places.length > 2
    if (mesh.visible) rebuild()
  }

  function clear() {
    places = []
    tick = null
    mesh.visible = false
  }
  return { mesh, draw, clear }
}

const offsideColor = 0xff4d5e, aimColor = 0xffffff
// The aim is shown from just ahead of the ball to this far on, which is past
// what the taker's own figure hides.
const aimFrom = 0.4, aimTo = 5.6, aimWidth = 0.16, offsideWidth = 0.18, markLift = 0.07
const aimedKicks = ['freekick', 'penalty']

/** A strip on the grass, laid again only when asked to run somewhere else. */
function groundLine(name, ground, color, width) {
  const mesh = flat(name, [0, 0, 0, 0, 0, 0, 0, 0, 0], overlay({ color, opacity: 0.9 }))
  mesh.visible = false
  let built = ''
  return {
    mesh,
    lay(court, path) {
      const key = `${court.pitch}/${path.flat().join('/')}`
      if (key === built) return
      built = key
      mesh.geometry.dispose()
      mesh.geometry = new T.BufferGeometry()
      mesh.geometry.setAttribute('position',
        new T.Float32BufferAttribute(strip([], court, ground, path, width, markLift), 3))
    },
  }
}

/** The line across the court an offside was judged by, for a moment after. */
export function offsideLine(ground) {
  const line = groundLine('match offside line', ground, offsideColor, offsideWidth)
  let read = newsReader(), id = null, until = 0
  function draw(view) {
    const called = read(view).findLast((e) => e.kind === 'offside')
    if (view.id !== id) until = 0
    id = view.id
    if (called) {
      until = view.tick + TIMES.offsideLine
      line.lay(view.court, [[called.u, -view.court.halfWidth], [called.u, view.court.halfWidth]])
    }
    line.mesh.visible = view.tick < until
  }
  function clear() {
    read = newsReader()
    until = 0
    line.mesh.visible = false
  }
  return { mesh: line.mesh, draw, clear }
}

/** The way my free kick or penalty would be struck now. */
export function aimLine(ground) {
  const line = groundLine('match aim line', ground, aimColor, aimWidth)
  function draw(view) {
    const { restart, ball } = view
    const me = view.players[view.me]
    line.mesh.visible = Boolean(me && restart?.mine && aimedKicks.includes(restart.kind) && !view.paused)
    if (!line.mesh.visible) return
    const along = (d) => [ball.u + me.fu * d, ball.v + me.fv * d]
    line.lay(view.court, [along(aimFrom), along(aimTo)])
  }
  return { mesh: line.mesh, draw }
}
