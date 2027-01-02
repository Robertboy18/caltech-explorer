// A room host on a hand-made room clock, fed frames packed from real match
// states.
import { roomHost } from '../src/matchPlay/online.js'
import { assign, createMatch, summary } from '../src/match/state.js'
import { packFrame } from '../src/match/wire.js'
import { court, yawFromFace } from '../src/match/court.js'
import { toPitch, toWorld } from '../src/gameplay/soccer.js'
import { ballRadius } from '../src/gameplay/soccer.js'

export const field = court(0, 3)
export const still = { u: 0, v: 0, h: ballRadius, du: 0, dv: 0, dh: 0 }

/** A 3 a side match with person '7' in slot 1 and '9' in slot 4. */
export function state(more = {}) {
  let s = createMatch({ id: 'm1', format: 3, minutes: 3 })
  s = assign(assign(s, 1, '7'), 4, '9')
  return { ...s, phase: 'live', tick: 6000, ...more }
}

export const withPlayer = (s, slot, patch) =>
  ({ ...s, players: s.players.map((p, i) => (i === slot ? { ...p, ...patch } : p)) })

export function rig({ me = 7, ...options } = {}) {
  const world = { now: 100_000, sent: [], placed: [], away: false, drawn: new Map(), sendOk: true }
  const player = { x: 0, z: 0, yaw: 0 }
  let record = null, n = 0
  const host = roomHost({
    me: () => me,
    record: () => record,
    send: (m) => (world.sendOk ? (world.sent.push(m), true) : false),
    now: () => world.now,
    pose: () => (world.away ? null : { ...player }),
    place: (at) => {
      world.placed.push(at)
      Object.assign(player, at)
    },
    drawn: (id) => world.drawn.get(id),
    velocity: () => undefined,
    ...options,
  })
  const tickNow = () => Math.floor((world.now * 60) / 1000)
  /** Deliver a state as the room would, `late` milliseconds old. */
  function send(s, { late = 0, more = {}, rec } = {}) {
    record = rec ?? { ...summary(s), organiser: '7', startsAt: 0 }
    const frame = { ...packFrame(s, ++n), tick: tickNow() - Math.round((late * 60) / 1000), ...more }
    host.frame(frame)
    return frame
  }
  /** Draw frames for so long; the last view. */
  function run(ms, step = 1000 / 60) {
    let view = host.view(world.now)
    for (let t = 0; t < ms; t += step) {
      world.now += step
      view = host.view(world.now)
    }
    return view
  }
  const stand = (u, v, fu = 1, fv = 0) => {
    const [x, z] = toWorld(0, u, v)
    Object.assign(player, { x, z, yaw: yawFromFace(0, fu, fv) })
  }
  const at = () => toPitch(0, player.x, player.z)
  return { host, world, player, send, run, stand, at, tickNow }
}
