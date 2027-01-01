// The room's server core and two screens running online.js, joined by a made-up
// network: each message is late by the latency and some jitter, in order.
// Both people run at the ball and strike it at each other's goal.
import { lobby, enter, handle } from '../rooms/state.js'
import { tickMatch } from '../rooms/match.js'
import { ground } from '../rooms/playfield.js'
import { validCommand } from '../src/together/protocol.js'
import { roomHost } from '../src/matchPlay/online.js'
import { court, yawFromFace } from '../src/match/court.js'
import { toPitch, toWorld } from '../src/gameplay/soccer.js'
import { next } from '../src/match/rng.js'

const epochWall = 1_000_000
const frameMs = 1000 / 60, serverMs = 50, shareMs = 100
const run = 7, field = court(0, 3)
const settings = { field: 0, format: 3, level: 0, minutes: 5, offside: 0, decider: 0, walls: 0 }

function random(seed) {
  let state = seed
  return () => {
    const [value, after] = next(state)
    state = after
    return value
  }
}

/** A one way link: what is put in comes out later, in the same order. */
function link(latency, jitter, dice) {
  let queue = [], last = 0
  return {
    put(t, msg) {
      last = Math.max(last, t + latency + dice() * jitter)
      queue.push({ at: last, msg: structuredClone(msg) })
    },
    take(t) {
      const due = queue.filter((m) => m.at <= t)
      queue = queue.slice(due.length)
      return due
    },
  }
}

// `open` sends the CPU team mates off, so that the two people meet the ball far
// more often; the keepers stay.
export function network({ latency, jitter = latency * 0.4, seed = 1, open = false }) {
  const dice = random(seed)
  const s = lobby(crypto.randomUUID(), epochWall)
  let t = 0, nextTick = 0, football = 'null'
  // What the room's match was at each of its ticks.
  const history = []

  function client(member, start) {
    const c = {
      member, id: member.id, up: link(latency, jitter, dice), down: link(latency, jitter, dice),
      record: null, at: { ...start, yaw: 0 }, seq: 0, sent: null, sharedAt: -Infinity, jumping: true,
      latest: null, view: null, pressedAt: 0, kicks: [], naks: 0,
    }
    c.say = (msg) => {
      if (msg.type === 'match' && !validCommand(msg)) throw Error('Refused: ' + JSON.stringify(msg))
      c.up.put(t, msg)
    }
    c.share = () => {
      const jump = c.jumping || !c.sent || Math.hypot(c.at.x - c.sent.x, c.at.z - c.sent.z) > 3
      c.sent = { x: c.at.x, z: c.at.z }
      c.sharedAt = t
      c.jumping = false
      const { x, z, yaw } = c.at
      c.say({
        type: 'move', seq: ++c.seq, jump,
        pose: { room: '', x, z, y: ground(x, z), yaw, pitch: 0, mode: 0 },
      })
    }
    c.host = roomHost({
      me: () => c.id,
      record: () => c.record,
      // As client.js does: the pose goes first, then the act.
      send: (msg) => {
        if (msg.action === 'act') {
          c.share()
          c.actN = msg.n
        }
        c.say(msg)
        return true
      },
      // The room clock as each screen estimates it, a little out.
      now: () => t + c.skew,
      pose: () => ({ ...c.at }),
      place: (spot) => {
        Object.assign(c.at, spot)
        c.jumping = true
      },
      // Another's figure is where the room last had them, one link ago.
      drawn: (id) => c.figures.get(id),
    })
    c.figures = new Map()
    c.skew = (dice() - 0.5) * 20
    return c
  }

  const spot = (u, v) => {
    const [x, z] = toWorld(0, u, v)
    return { x, z }
  }
  const clients = [spot(-8, 14), spot(8, -14)].map((start) => client(enter(s, s.key, null, epochWall), start))

  const toAll = (msg) => clients.forEach((c) => c.down.put(t, msg))

  function published() {
    const now = JSON.stringify(s.world.football)
    if (now === football) return
    football = now
    toAll({ type: 'record', record: s.world.football })
  }

  function server() {
    for (const c of clients)
      for (const { at, msg } of c.up.take(t)) {
        const result = handle(s, c.member, msg, epochWall + at)
        if (result?.event?.type === 'correct') c.down.put(t, result.event)
        published()
      }
    if (t < nextTick) return
    nextTick += serverMs
    const { frame } = tickMatch(s, t)
    published()
    if (frame) for (const c of clients) if (c.member.watch) c.down.put(t, frame)
    // Moves are relayed to the others.
    for (const c of clients)
      for (const other of clients)
        if (other !== c && c.member.pose)
          other.down.put(t, { type: 'move', id: c.id, pose: c.member.pose })
    if (s.match) history.push({ t, match: s.match })
  }

  function receive(c) {
    for (const { msg } of c.down.take(t)) {
      if (msg.type === 'match') {
        c.latest = msg
        c.host.frame(msg)
      } else if (msg.type === 'record') c.record = msg.record
      else if (msg.type === 'move') c.figures.set(msg.id, msg.pose)
      else if (msg.type === 'correct') Object.assign(c.at, { x: msg.pose.x, z: msg.pose.z })
    }
  }

  // Run at the ball, stand to take a restart, and strike when it is near.
  function play(c) {
    const view = c.host.view(t)
    c.view = view
    if (!view || view.me < 0 || view.phase === 'lobby') return
    const [u, v] = toPitch(0, c.at.x, c.at.z)
    const team = view.players[view.me].team
    const toward = view.sides[team]
    const aim = (spread) => yawFromFace(0, toward, (dice() - 0.5) * spread)
    const press = (kind, power = 0) => {
      c.pressedAt = t
      const ball = { ...view.ball }
      if (c.host.act({ kind, yaw: aim(1.2), power }))
        c.kicks.push({ kind, t, ball, slot: view.me, n: c.actN })
    }
    if (view.restart?.mine) {
      if (view.restart.seconds < 5 && t - c.pressedAt > 700) press('pass')
      return
    }
    const du = view.ball.u - u, dv = view.ball.v - v, away = Math.hypot(du, dv)
    // The two weave apart from one another so that neither simply shadows.
    const weave = Math.sin(t / 700 + c.id * 2) * 0.6
    if (away > 0.5) {
      const step = (run * frameMs) / 1000 / away
      const [nu, nv] = c.host.constrain(
        Math.max(-field.halfLength, Math.min(field.halfLength, u + du * step - dv * step * weave)),
        Math.max(-field.halfWidth, Math.min(field.halfWidth, v + dv * step + du * step * weave)),
      )
      const [x, z] = toWorld(0, nu, nv)
      Object.assign(c.at, { x, z, yaw: yawFromFace(0, du / away, dv / away) })
    }
    // With the ball they carry it a moment, then strike it.
    c.held = view.owner === view.me ? (c.held ?? t) : null
    if (t - c.pressedAt < 600) return
    const theirs = view.owner >= 0 && view.players[view.owner].team !== team
    if (c.held !== null ? t - c.held > 100 : away < 1 && view.owner < 0)
      press(dice() < 0.6 ? 'pass' : 'shot', dice())
    else if (theirs && away < 2) press('tackle')
  }

  function step() {
    t += frameMs
    server()
    for (const c of clients) {
      receive(c)
      play(c)
      if (t - c.sharedAt >= shareMs) c.share()
    }
  }

  const wait = (ms, each) => {
    for (const end = t + ms; t < end; ) {
      step()
      each?.()
    }
  }

  // Both watch, one invites, the other joins, and they kick off.
  for (const c of clients) {
    c.share()
    c.say({ type: 'match', action: 'watch' })
  }
  wait(1000)
  clients[0].say({ type: 'match', action: 'create', ...settings })
  wait(1500)
  // The room draws its own seed; a fixed one makes a run repeatable.
  if (!s.match) throw Error('No match was made')
  s.match = { ...s.match, seed }
  clients[1].say({ type: 'match', action: 'join', team: -1 })
  wait(1500)
  clients[0].say({ type: 'match', action: 'start' })
  wait(1000)
  if (open)
    s.match = {
      ...s.match,
      players: s.match.players.map((p) =>
        p.human === null && p.role === 'field' ? { ...p, offUntil: 1e9 } : p),
    }

  return {
    s, clients, history, wait,
    get t() {
      return t
    },
  }
}
