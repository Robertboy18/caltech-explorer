// The room host: a shared match as the room tells it, with my own ball and
// presses shown at once (spec section 8). The room runs the match; nothing here
// rules on it. Hosts share the interface set out in solo.js; this one also has
//   frame(msg)            a match message from the room
//   end(), rematch()      for the organiser
// A place nobody asked for just now moves me only if I am still about the
// court; else it is given up (absent).
//   slot                  mine once I have arrived, else -1
// view(at, bystander) is null until a frame and the room's record have both
// arrived; a bystander is given no slot and is not moved. It adds `pending` (my
// place is kept while the CPU plays it) and `waiting` (the room has gone quiet).
import { KINDS } from '../match/config.js'
import { court, faceFromYaw, yawFromFace } from '../match/court.js'
import { keepOut, takerSpot } from '../match/restarts.js'
import { spotOf } from '../match/state.js'
import { FLAGS } from '../match/wire.js'
import { toPitch, toWorld } from '../gameplay/soccer.js'
import { goneBeyond, outsideBy } from './area.js'
import { buildView } from './viewState.js'
import { frameBuffer } from './onlineFrames.js'
import { ballModel } from './onlineBall.js'
import { matchNews, ownMoves } from './onlineMoves.js'

// No frame for this long in play, and the room is being waited for.
const quiet = 2000
const playing = (phase) => phase !== 'lobby' && phase !== 'fulltime'
// Faster than anyone runs is a jump to a new place, and how quickly a measured
// speed follows.
const jump = 15
// My own figure is exact; another's arrives in steps.
const exact = 60, smoothed = 12
// A player's place is taken this far behind the CPU still playing it.
const beside = 1.5
const restartKey = ({ phase, restart: r }) =>
  phase === 'restart' && r ? `${r.kind}:${r.latest}:${r.taker}` : ''
const clamp = (x, half) => Math.max(-half, Math.min(half, x))

/** Where a person is and how fast they are going, from where they are seen. */
function walking(seen, follow) {
  const last = new Map()
  return (slot, dt) => {
    const at = seen(slot)
    if (!at) {
      last.delete(slot)
      return null
    }
    const was = last.get(slot)
    let du = was?.du ?? 0, dv = was?.dv ?? 0
    // No time has passed: the movement counts at the next frame.
    if (was && !(dt > 0)) return { ...at, du, dv }
    if (was) {
      const vu = (at.u - was.u) / dt, vv = (at.v - was.v) / dt
      const k = Math.hypot(vu, vv) > jump ? 0 : Math.min(1, follow * dt)
      du += (vu - du) * k
      dv += (vv - dv) * k
      if (Math.hypot(vu, vv) > jump) du = dv = 0
    }
    const body = { ...at, du, dv }
    last.set(slot, body)
    return body
  }
}

/**
 * @param {object} options
 * @param {()=>number|undefined} options.me  my id in the room
 * @param {()=>object|null|undefined} options.record  world.football
 * @param {(msg:object)=>boolean} options.send  to the room; false if it cannot go
 * @param {()=>number} options.now  room time in ms
 * @param {()=>({x:number, z:number, yaw:number}|null)} options.pose  my player,
 *   or null while they cannot play
 * @param {(at:{x:number, z:number, yaw:number})=>void} options.place  move my
 *   player there, from anywhere
 * @param {(id:number)=>({x:number, z:number, yaw?:number}|undefined)} [options.drawn]
 *   where another person's figure is drawn
 * @param {()=>boolean} [options.wanted]  whether I have just asked for a place
 * @param {()=>void} [options.absent]  the place found is not one to take up
 */
export function roomHost({
  me, record, send, now, pose, place, drawn = () => undefined,
  wanted = () => true, absent = () => {},
}) {
  const frames = frameBuffer(), ball = ballModel(), news = matchNews()
  const moves = ownMoves(news, ball)
  // The record of the match the frames are of.
  let rec = null, last = null, heardAt = 0, menu = false, numbered = 0
  // Which place I have been put in, and which restart has been dealt with.
  let placed = '', handled = ''
  // The match as drawn last, which a press acts on.
  let shown = null

  const tickNow = () => (now() * 60) / 1000

  function seat(latest) {
    const slot = latest ? latest.players.findIndex((p) => p.human === String(me())) : -1
    const pending = slot >= 0 && latest.pending.includes(slot)
    return { slot, pending, mine: pending ? -1 : slot }
  }

  // What the sim's helpers read of a player, which frames send only as flags.
  function timed(p, tick) {
    const on = (bit) => (p.flags & bit ? tick + 1 : 0)
    return { ...p, offUntil: on(FLAGS.off), stun: on(FLAGS.stunned) }
  }

  // The match in the shape those helpers take, at a tick.
  function stateOf(frame, tick) {
    return {
      ...frame, pitch: rec.pitch, format: frame.players.length / 2, level: rec.level, opts: rec.opts,
      seed: 1, tick, players: frame.players.map((p) => timed(p, tick)),
    }
  }

  function stand(spot) {
    const [x, z] = toWorld(rec.pitch, spot.u, spot.v)
    place({ x, z, yaw: yawFromFace(rec.pitch, spot.fu, spot.fv) })
  }

  // Where a place newly mine is: on the court as the match has it.
  function arrival(latest, slot, pending) {
    const s = stateOf(latest, Math.floor(tickNow()))
    const row = latest.players[slot]
    if (pending) {
      const field = court(rec.pitch, s.format), own = -latest.sides[row.team]
      return {
        u: clamp(row.u + own * beside, field.halfLength), v: clamp(row.v, field.halfWidth),
        fu: -own, fv: 0,
      }
    }
    if (latest.phase === 'lobby' || latest.phase === 'countdown') return spotOf(s, slot)
    if (latest.phase !== 'restart' || !latest.restart) return row
    if (latest.restart.taker === slot) return takerSpot(s)
    return lined(latest, slot) ? spotOf(s, slot) : row
  }

  // Whether a restart lines me up on my place: a kickoff, unless I am sent off.
  const lined = (latest, slot) =>
    latest.restart.kind === 'kickoff' && !(latest.players[slot].flags & FLAGS.off)

  // Whether my player is still where they could be playing from.
  function about(latest) {
    const at = pose()
    return Boolean(at) &&
      outsideBy(court(rec.pitch, latest.players.length / 2), at.x, at.z) <= goneBeyond
  }

  // The room moves a person only when they join, at a kickoff and to take a
  // restart; my player has to be moved with it.
  function settle(latest, { slot, pending }) {
    if (slot < 0) {
      placed = ''
      return
    }
    const key = `${latest.id}:${slot}`, restart = restartKey(latest)
    if (key !== placed) {
      // A new slot in a match I was already in: the room has shuffled places.
      const renumbered = placed.startsWith(`${latest.id}:`)
      placed = key
      handled = pending ? '' : restart
      if (wanted() || about(latest)) stand(arrival(latest, slot, pending))
      else if (!renumbered) absent()
      return
    }
    if (pending || restart === handled) return
    handled = restart
    const mine = restart && latest.restart.taker === slot
    if (!restart || (!mine && !lined(latest, slot)) || !pose()) return
    const s = stateOf(latest, Math.floor(tickNow()))
    stand(mine ? takerSpot(s) : spotOf(s, slot))
  }

  const here = (u, v, yaw) => {
    const [fu, fv] = faceFromYaw(rec.pitch, yaw)
    return { u, v, fu, fv }
  }
  const mine = walking(() => {
    const at = pose()
    if (!at) return null
    const [u, v] = toPitch(rec.pitch, at.x, at.z)
    return here(u, v, at.yaw)
  }, exact)
  const others = walking((slot) => {
    const row = frames.latest.players[slot]
    const at = drawn(Number(row.human))
    if (!at) return null
    const [u, v] = toPitch(rec.pitch, at.x, at.z)
    return { u, v, fu: row.fu, fv: row.fv }
  }, smoothed)

  // Every person's body this frame, by slot.
  function bodies(latest, slot, dt) {
    const found = new Map()
    latest.players.forEach((p, i) => {
      if (p.human === null || latest.pending.includes(i)) return
      const body = i === slot ? mine('me', dt) : others(i, dt)
      if (body) found.set(i, body)
    })
    return found
  }

  function players(frame, between, seen, slot, own, tick) {
    return between.map((p, i) => {
      const row = frame.players[i], body = seen.get(i)
      const human = frame.pending.includes(i) ? null : row.human
      const moved = body ? { u: body.u, v: body.v, du: body.du, dv: body.dv, fu: body.fu, fv: body.fv } : {}
      const extra = i !== slot ? {} : {
        flags: row.flags | (own.calling ? FLAGS.calling : 0),
        lunge: own.lunge && { ...own.lunge, until: tick + 1 },
      }
      const drawnAt = { ...p, slot: i, team: row.team, role: row.role, flags: row.flags, bin: row.bin, human }
      return timed({ ...drawnAt, ...moved, ...extra }, tick)
    })
  }

  // What a press would find: the match now, not as it is drawn.
  function present(latest, s, tick) {
    const whole = Math.floor(tick)
    return {
      ...stateOf(latest, whole), ball: s.ball, owner: s.owner,
      players: s.players.map((p) => timed(p, whole)),
    }
  }

  function view(at, bystander = false) {
    const latest = frames.latest
    const said = record()
    if (said && said.id === latest?.id) rec = said
    if (!latest || rec?.id !== latest.id) return null
    const dt = last === null ? 0 : Math.max(0, Math.min(0.1, (at - last) / 1000))
    last = at
    const held = bystander ? { slot: -1, pending: false, mine: -1 } : seat(latest)
    if (!bystander) settle(latest, held)
    const slot = held.mine
    const tick = tickNow(), drawnAt = frames.renderTick(tick)
    const { base, players: between, ball: betweenBall } = frames.at(drawnAt)
    const field = court(rec.pitch, latest.players.length / 2)
    const seen = bodies(latest, slot, dt)
    const struck = ball.update({
      latest, tick, dt, me: slot, between: betweenBall, drawn: base, court: field,
      walls: Boolean(rec.opts.walls), lag: frames.lag, body: (i) => seen.get(i) ?? null,
    })
    const own = slot >= 0 ? moves.at(tick, latest, slot) : {}
    const events = news.upTo(drawnAt, slot)
    const s = {
      ...stateOf(base, drawnAt), sides: base.sides, goals: rec.result?.goals ?? [], events,
      owner: struck.owner, hands: base.hands && struck.owner === base.owner, ball: struck.ball,
      players: players(latest, between, seen, slot, own, drawnAt),
    }
    shown = slot < 0 ? null : present(latest, s, tick)
    return {
      ...buildView(s, { me: slot, court: field, paused: menu ? 'menu' : null }),
      pending: held.pending,
      waiting: playing(latest.phase) && now() - heardAt > quiet,
    }
  }

  function frame(msg) {
    const got = frames.add(msg, tickNow())
    if (!got) return
    heardAt = now()
    // Out of my place: the next one is new, even into the same slot.
    if (!got.frame.players.some((p) => p.human === String(me()))) placed = ''
    if (!got.fresh) return news.heard(got.frame)
    news.baseline(got.frame)
    ball.reset()
    moves.reset()
  }

  function act({ kind, yaw, power = 0 } = {}) {
    const latest = frames.latest
    const { mine: slot } = seat(latest)
    if (!shown || slot < 0 || menu || !playing(latest.phase) || !KINDS.includes(kind) || !Number.isFinite(yaw))
      return false
    const n = Math.max(numbered, latest.ack[slot] ?? 0, latest.nak[slot] ?? 0) + 1
    // The room takes yaws within a turn; a player's runs on without end.
    const turned = Math.atan2(Math.sin(yaw), Math.cos(yaw))
    const charged = Math.max(0, Math.min(1, Number(power) || 0))
    const tick = Math.floor(tickNow())
    if (!send({ type: 'match', action: 'act', kind, n, at: tick, yaw: turned, power: charged })) return false
    numbered = n
    const [fu, fv] = faceFromYaw(rec.pitch, turned)
    moves.press({ ...shown, tick }, slot, { kind, fu, fv, power: charged, n })
    return true
  }

  const tell = (action, more) => send({ type: 'match', action, ...more })

  return {
    kind: 'room',
    frame,
    view,
    act,
    join: (team) => tell('join', { team }),
    start: () => tell('start'),
    end: () => tell('end'),
    rematch: () => tell('rematch'),
    leave: () => tell('leave'),
    /** Hold me out of the gap at a restart, or on the spot when I take it. */
    constrain(u, v) {
      const latest = frames.latest
      const { mine: slot } = seat(latest)
      if (slot < 0 || latest.phase !== 'restart' || !latest.restart) return [u, v]
      const s = stateOf(latest, Math.floor(tickNow()))
      if (latest.restart.taker !== slot) return keepOut(s, slot, u, v)
      // Not before I have been put there, which the room must be told of.
      if (restartKey(latest) !== handled) return [u, v]
      const spot = takerSpot(s)
      return [spot.u, spot.v]
    },
    /** The menu is up. The match goes on. */
    pause(reason, on) {
      if (reason === 'menu') menu = on
    },
    get paused() {
      return menu ? 'menu' : null
    },
    get slot() {
      return seat(frames.latest).mine
    },
  }
}
