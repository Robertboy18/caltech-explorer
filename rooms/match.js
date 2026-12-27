// The room's side of a shared match: commands from members, the tick that hosts
// the engine, and the frames sent to those watching. world.football changes
// only for a lobby, roster, goal, period or end, since each change is stored.
import { createMatch, assign } from '../src/match/state.js'
import { start } from '../src/match/referee.js'
import { setRestart } from '../src/match/restarts.js'
import { act } from '../src/match/act.js'
import { packFrame, actionOf } from '../src/match/wire.js'
import { TICK, TIMES, V, ticks } from '../src/match/config.js'
import {
  memory, record, seat, unseat, reserve, resize, openSlot, seatOf, reservedSlot, deserted,
} from './matchSeats.js'
import { observe, bodiesAt, stepRoom, arrivals, absences, forfeit } from './matchPeople.js'

// Room time in ms. The engine's ticks count from the same zero.
const tickAt = (now) => Math.floor((now * 60) / 1000)
const lobbyFor = TIMES.lobby * TICK
const emptyFor = ticks(10)
// Further behind than this, the match jumps ahead without replaying.
const behind = 30
// 10 Hz while playing.
const frameEvery = 6
const createEvery = 10000
// A person may not strike in open play this soon after a jump.
const jumpFor = 1500
// Kicks and tackles have their own allowance: 8 at once, 5 a second.
const burst = 8, refill = 0.005
const playing = (m) => m.phase !== 'lobby' && m.phase !== 'fulltime'

/** The free ball may not be touched on a pitch with a match being played. */
export const refusesBall = (world, pitch) =>
  world.football?.phase === 'playing' && world.football.pitch === pitch

export function endMatch(s) {
  s.match = null
  s.world.football = null
  return { changed: true, frame: null }
}

const refuse = (p, text) => ({ event: { type: 'notice', text }, to: [p.id] })
function publish(s) {
  memory(s).dirty = true
  return record(s) ? { world: true } : {}
}

/** Start at once if nobody connected is left to wait for. */
function open(s, m, now) {
  const waiting = s.players.some((q) => !q.until && seatOf(m, String(q.id)) < 0)
  return waiting ? m : { ...start(m), startsAt: now }
}

function fresh(options, organiser, now) {
  const [seed] = crypto.getRandomValues(new Uint32Array(1))
  const m = createMatch({ ...options, id: crypto.randomUUID(), seed, tick: tickAt(now) })
  return { ...m, joining: [], order: [], organiser, startsAt: now + lobbyFor }
}

const running = (s) => s.match && s.match.phase !== 'fulltime'

// The held slot of someone who is back, unless they are already on their way.
function reclaim(m, id) {
  const slot = reservedSlot(m, id)
  return slot >= 0 && seatOf(m, id) < 0 ? seat(m, slot, id) : m
}

const muted = 'Muted players cannot start a match.'

const commands = {
  watch(s, p) {
    // Only a new watcher is owed a frame, so asking again sends nothing.
    if (!p.watch) memory(s).dirty = true
    p.watch = true
    // Someone back after a dropped link takes their held slot again.
    const id = String(p.id)
    if (s.match) s.match = reclaim(s.match, id)
    return record(s) ? { world: true } : {}
  },

  create(s, p, msg, now) {
    if (p.quiet) return refuse(p, muted)
    if (running(s)) return refuse(p, 'A match is already running in this room.')
    if (p.matchAt > now) return refuse(p, 'Wait a moment before starting another match.')
    p.matchAt = now + createEvery
    const { field: pitch, format, level, minutes, offside, decider, walls } = msg
    const id = String(p.id)
    const m = fresh({
      pitch, format, level, minutes,
      offside: Boolean(offside), decider: Boolean(decider), walls: Boolean(walls),
    }, id, now)
    s.match = open(s, seat(m, openSlot(m, 0, p.pose, id), id), now)
    return publish(s)
  },

  join(s, p, msg) {
    let m = s.match
    if (!running(s)) return refuse(p, 'There is no match to join.')
    const id = String(p.id)
    const mine = Math.max(seatOf(m, id), reservedSlot(m, id))
    if (mine >= 0 && (msg.team === -1 || m.players[mine].team === msg.team)) {
      s.match = reclaim(m, id)
      return publish(s)
    }
    // A lobby grows only for one person more than it has slots, never because
    // the colour they chose is taken.
    const crowded = () => mine < 0 && openSlot(m, -1) < 0
    if (crowded() && m.phase === 'lobby' && m.format < 5) m = resize(m, 5)
    const slot = openSlot(m, msg.team, p.pose, id)
    if (slot < 0)
      return refuse(p, crowded() ? 'The match is full. You can watch.' : 'That team is full.')
    s.match = seat(unseat(m, id), slot, id)
    return publish(s)
  },

  leave(s, p, msg, now) {
    return releaseMatch(s, p, now, true) ? { world: true } : {}
  },

  start(s, p, msg, now) {
    const m = s.match
    if (m?.phase !== 'lobby' || m.organiser !== String(p.id)) return {}
    s.match = { ...start(m), startsAt: now }
    return publish(s)
  },

  end(s, p) {
    if (!s.match || (s.match.organiser !== String(p.id) && s.host !== p.id)) return {}
    endMatch(s)
    return { world: true }
  },

  rematch(s, p, msg, now) {
    const old = s.match
    if (old?.phase !== 'fulltime' || old.organiser !== String(p.id)) return {}
    if (p.quiet) return refuse(p, muted)
    const { pitch, format, level, opts } = old
    let next = { ...fresh({ pitch, format, level, ...opts }, old.organiser, now), order: old.order }
    for (const q of old.players) if (q.human !== null) next = assign(next, q.slot, q.human)
    for (const j of old.joining) next = assign(next, j.slot, j.id)
    s.match = open(s, next, now)
    return publish(s)
  },
}

/** Every match message but act. `now` is room time. */
export function matchCommand(s, p, msg, now) {
  if (!Object.hasOwn(commands, msg.action)) return
  if (s.world.motion.falls[p.id] && ['create', 'join', 'rematch'].includes(msg.action)) return
  return commands[msg.action](s, p, msg, now)
}

/** A move or teleport that jumped, at room time `now`. */
export function noteJump(s, p, now) {
  p.jumpedAt = now
  if (s.match?.v === V) s.match = forfeit(s.match, String(p.id))
}

/**
 * A kick, tackle or call. The server works out what it does; the answer goes
 * out in the next frame's ack or nak. `wall` pays the allowance.
 */
export function actCommand(s, p, msg, wall, now) {
  p.actBudget = Math.min(burst, (p.actBudget ?? burst) + Math.max(0, wall - (p.actAt ?? wall)) * refill)
  p.actAt = wall
  if (p.actBudget < 1) return
  p.actBudget--
  const m = s.match
  const id = String(p.id)
  const slot = m ? seatOf(m, id) : -1
  if (slot < 0) return
  const run = memory(s)
  run.dirty = true
  run.idle.delete(id)
  const jumped = m.phase === 'live' && now - p.jumpedAt < jumpFor
  if (m.players[slot].human !== id || s.world.motion.falls[p.id] || jumped)
    s.match = { ...m, nak: { ...m.nak, [slot]: msg.n } }
  else s.match = act(m, slot, actionOf(m.pitch, msg), run.history).state
  return {}
}

// A saved match this code cannot read is dropped, so that the room still opens.
function salvaged(s, task) {
  try {
    return task()
  } catch (e) {
    console.error(e)
    return endMatch(s).changed
  }
}

/** A member has dropped (their slot waits) or left (it does not). `now` is room time. */
export function releaseMatch(s, p, now, explicit) {
  // A saved match of another version is left for resumeMatch to drop.
  if (s.match?.v !== V) return false
  const id = String(p.id)
  return salvaged(s, () => {
    s.match = explicit ? unseat(s.match, id) : reserve(s.match, id, tickAt(now))
    return record(s)
  })
}

// Where everyone was is kept too, for judging a tackle as its maker saw it.
const historyOf = ({ tick, epoch, owner, ball, players }) =>
  ({ tick, epoch, owner, ball, players: players.map((p) => [p.u, p.v]) })

function advanceTo(s, m, run, target, now) {
  observe(s, m, run, now)
  let next = m
  while (next.tick < target) {
    next = stepRoom(s, next, bodiesAt(s, next, run, (next.tick + 1) * TICK))
    run.history.push(historyOf(next))
    if (run.history.length > TIMES.history) run.history.shift()
  }
  return next
}

/** Move the match on to room time `now`. */
function play(s, run, now) {
  let m = s.match
  const target = tickAt(now)
  if (Math.abs(target - m.tick) > behind) {
    m = { ...m, tick: target - 1 }
    run.history = []
    run.idle.clear()
    run.away.clear()
  }
  if (m.phase === 'lobby' && now >= m.startsAt) m = { ...start(m), startsAt: now }
  if (target <= m.tick) return m
  return advanceTo(s, absences(s, arrivals(s, m), run), run, target, now)
}

/** Full time has had its turn, or nobody has been in the match for 10 s. */
function over(s) {
  const m = s.match
  if (m.phase === 'fulltime') return m.tick >= m.until
  if (!deserted(m)) {
    if (m.emptyAt !== undefined) s.match = { ...m, emptyAt: undefined }
    return false
  }
  if (m.emptyAt === undefined) s.match = { ...m, emptyAt: m.tick }
  return m.tick - s.match.emptyAt >= emptyFor
}

// Someone on their way is named in their slot, so their screen takes them there.
function frameOf(m, n) {
  const frame = packFrame(m, n)
  if (!m.joining.length) return frame
  const coming = new Map(m.joining.map((j) => [j.slot, j.id]))
  const players = frame.players.map((row, slot) =>
    coming.has(slot) ? [...row.slice(0, -1), coming.get(slot)] : row)
  return { ...frame, players, pending: [...coming.keys()] }
}

/** A frame when one is due: on a change at once, and at 10 Hz while playing. */
function dueFrame(s, run) {
  const m = s.match
  if (!s.players.some((p) => p.watch && !p.until)) return null
  const key = JSON.stringify([m.phase, m.epoch, m.ack, m.nak])
  const due = run.dirty || key !== run.sent?.key ||
    (playing(m) && m.tick - run.sent.tick >= frameEvery)
  if (!due) return null
  // Taken from the clock, so numbers still rise after a server restart has put
  // the match back to an older checkpoint.
  run.n = Math.max(run.n + 1, Date.now())
  run.sent = { key, tick: m.tick }
  run.dirty = false
  return frameOf(m, run.n)
}

/**
 * One worker callback's worth of the match, at room time `now`.
 * @returns {{changed:boolean, frame:object|null}} changed: world.football did
 */
export function tickMatch(s, now) {
  if (!s.match) return { changed: record(s), frame: null }
  const run = memory(s)
  s.match = play(s, run, now)
  if (over(s)) return endMatch(s)
  const changed = record(s)
  return { changed, frame: dueFrame(s, run) }
}

/**
 * Carry a saved match over a server restart: a ball in play is dropped, a goal
 * or countdown goes to the kickoff, and timed waits keep what was left.
 */
export function resumeMatch(s, now) {
  if (s.match?.v !== V) {
    delete s.match
    s.world.football = null
    return
  }
  salvaged(s, () => carryOn(s, now))
}

function carryOn(s, now) {
  const m = s.match
  const tick = tickAt(now)
  const until = m.until ? m.until + tick - m.tick : 0
  const moved = { ...m, tick, until, emptyAt: undefined }
  const { phase, ball } = m
  if (phase === 'live')
    s.match = setRestart(moved, { kind: 'drop', team: m.touches.at(-1)?.team ?? 0, u: ball.u, v: ball.v })
  else if (phase === 'restart') s.match = setRestart(moved, m.restart)
  else if (phase === 'goal' || phase === 'countdown') {
    const team = phase === 'goal' ? 1 - m.goals.at(-1).team : (m.period - 1) % 2
    s.match = setRestart(moved, { kind: 'kickoff', team, u: 0, v: 0 })
  } else s.match = moved
  record(s)
}
