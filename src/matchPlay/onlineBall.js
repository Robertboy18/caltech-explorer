// Where a shared match's ball is drawn. What I do to it shows at once: at my
// feet and off them it is predicted here. Otherwise it is the room's, flown on
// to now while loose and drawn with whoever carries it. A change of mind is
// eased in as an offset that dies away.
import { stepBall } from '../match/ball.js'
import { ownedBall } from '../match/control.js'
import { DT, REACH, TIMES, ticks } from '../match/config.js'
import { FLAGS } from '../match/wire.js'

// Ticks: how far a loose ball is run past its frame, how long a kick waits for
// its answer, how long a ball I have taken waits to be confirmed, and how long
// before it may be taken again.
const onward = 18, answerWithin = ticks(1.2), confirmWithin = 30, again = ticks(0.5)
// How long after the room has not agreed that I took it.
const doubted = ticks(2)
// Ticks past a press's arrival before the room's answer is guessed.
const margin = 9
// Seconds my kick may stay ahead of the room's, and how fast that is given up:
// never more than this much of each second, so it cannot turn back.
const mostLead = 0.5, giveUp = 0.4, giveRate = 1.5
// An offset dies away at these rates, faster when large; beyond snap it goes.
const near = 5, far = 10, large = 1, snap = 8
// The most of its own speed a moving ball gives back to a correction.
const back = 0.5
// Further than this from a carrier, the ball is not dragged to them.
const adrift = 8
// The room's ball this far from where I had it, and not coming back, has gone:
// sooner once someone else is known to have struck it, or the room has had time
// to see what I did.
const gone = 4, goneKnown = 2
const none = { u: 0, v: 0, h: 0 }
// Events that send the ball somewhere else.
const struck = ['shot', 'pass', 'lob', 'throw', 'save', 'catch', 'block']

const apart = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)
const loose = (phase) => phase === 'live' || phase === 'goal'
const restartOf = ({ phase, restart: r }) =>
  phase === 'restart' && r ? `${r.kind}:${r.latest}:${r.taker}` : ''
const down = (p) => Boolean(p.flags & (FLAGS.stunned | FLAGS.off))

const newest = (latest) => latest.events.at(-1)?.n ?? 0

/**
 * Whether the room's ball has left the place where I struck or took it.
 * @param {{from:{u:number, v:number}, heard:number}} had  the place, and the
 *   last event heard of then
 * @param {boolean} seen  whether the room's frame is late enough to know of it
 */
function left({ latest, me }, { from, heard }, seen) {
  const b = latest.ball, away = apart(b, from)
  const coming = latest.owner < 0 && (from.u - b.u) * b.du + (from.v - b.v) * b.dv > 0
  if (coming) return false
  const theirs = latest.events.some((e) => e.n > heard && e.slot !== me && struck.includes(e.kind))
  return away > (theirs || seen ? goneKnown : gone)
}

/** A loose ball so many ticks on. */
function flown(ball, on, court, walls) {
  let b = ball
  for (let i = 1; i <= on; i++) b = stepBall(b, court, walls).ball
  const part = (on - Math.floor(on)) * DT
  return { ...b, u: b.u + b.du * part, v: b.v + b.dv * part }
}

/** A carried ball brought on by dt behind a body that has already moved. */
function carried(ball, body, dt, court, walls, ownEnd) {
  const seed = apart(ball, body) > adrift ? { ...ball, u: body.u, v: body.v } : ball
  const steps = Math.max(1, Math.round(dt / DT)), each = dt / steps
  let b = seed
  for (let i = 1; i <= steps; i++) {
    const late = (steps - i) * each
    const then = { ...body, u: body.u - body.du * late, v: body.v - body.dv * late }
    b = ownedBall(b, then, each, court, walls, ownEnd)
  }
  return b
}

/** What is left of an offset after dt, against a ball moving as `moving`. */
function eased(offset, moving, dt) {
  const size = Math.hypot(offset.u, offset.v, offset.h)
  if (size > snap) return none
  const share = 1 - Math.exp(-(size > large ? far : near) * dt)
  let u = offset.u * share, v = offset.v * share
  const speed = Math.hypot(moving.du, moving.dv)
  if (speed > 1) {
    const over = (u * moving.du + v * moving.dv) / speed - back * speed * dt
    if (over > 0) {
      u -= (over * moving.du) / speed
      v -= (over * moving.dv) / speed
    }
  }
  return { u: offset.u - u, v: offset.v - v, h: offset.h * (1 - share) }
}

export function ballModel() {
  // My kick not yet ended: {n, pressed, from, heard, ball, tick, acked, epoch,
  // lead}.
  let flight = null
  // When and where I have taken the ball without the room saying so: {tick,
  // from, heard}.
  let taken = null
  let noTake = 0, wasMine = false
  // What is drawn, the ball it is eased toward, and which source that was.
  let shown = null, aim = null, offset = none, source = '', restart = ''

  function drop(tick, wait) {
    taken = null
    noTake = tick + wait
  }

  // The room's loose ball run on to now, and by `lead` seconds more.
  function served({ latest, tick, court, walls }, lead = 0) {
    if (!loose(latest.phase)) return latest.ball
    return flown(latest.ball, Math.max(0, Math.min(onward, tick - latest.tick)) + lead * 60, court, walls)
  }

  // Whether the room is bound to refuse my press: at once if play has stopped
  // or the ball has gone, and once it has had the press, if it would have
  // answered even a waiting one.
  function beaten(c) {
    const { latest, me, lag } = c
    const had = latest.tick - flight.pressed - lag - margin
    if (latest.phase === 'restart') {
      if (latest.restart?.taker !== me) return true
    } else if (latest.phase !== 'live' || (latest.owner !== me && left(c, flight, had > 0))) return true
    if (had <= 0) return false
    if (had > TIMES.buffer) return true
    if (latest.events.some((e) => e.n > flight.heard && e.slot !== me && struck.includes(e.kind)))
      return true
    return latest.owner >= 0 && latest.owner !== me
  }

  // My kick against what the room has said of it.
  function answer(c) {
    const { latest, me, tick, dt } = c
    if (flight && !flight.acked) {
      // The room answers each press by its number, in a frame of its own.
      if (latest.nak[me] === flight.n || tick - flight.pressed > answerWithin) flight = null
      else if (latest.ack[me] !== flight.n) flight = beaten(c) ? null : flight
      else {
        const room = served(c)
        const pace = room.du ** 2 + room.dv ** 2
        const ahead = pace && shown
          ? ((shown.u - room.u) * room.du + (shown.v - room.v) * room.dv) / pace
          : 0
        flight = { ...flight, acked: true, epoch: latest.epoch, lead: Math.max(0, Math.min(mostLead, ahead)) }
      }
      return
    }
    if (!flight) return
    // Someone else has had it, or there was a whistle.
    if (latest.epoch !== flight.epoch || latest.owner >= 0 || !loose(latest.phase)) flight = null
    // Only while the room's ball is being run on, or giving up would turn it back.
    else if (tick - latest.tick < onward) {
      flight = { ...flight, lead: flight.lead - dt * Math.min(giveUp, flight.lead * giveRate) }
      if (flight.lead < 0.01) flight = null
    }
  }

  // Whether the room shows the ball I took going elsewhere.
  function overtaken(c) {
    const { latest, me, lag } = c
    const theirs = latest.events.some((e) => e.n > taken.heard && e.slot !== me && struck.includes(e.kind))
    return theirs || left(c, taken, latest.tick - taken.tick - lag - margin > 0)
  }

  // Whether a loose ball has come to my feet, before the room can say so.
  function take(c) {
    const { latest, me, tick, body, lag } = c
    const mine = me >= 0 && latest.owner === me
    if (wasMine && !mine) noTake = tick + again
    wasMine = mine
    if (taken !== null) {
      if (mine) taken = null
      else if (latest.owner >= 0 || latest.phase !== 'live' || overtaken(c)) drop(tick, again)
      else if (tick - taken.tick > confirmWithin + 2 * lag) drop(tick, doubted)
      return
    }
    // A shootout kick in flight is nobody's but the keeper's.
    if (flight || me < 0 || latest.phase !== 'live' || latest.shootout || latest.owner >= 0 || tick < noTake) return
    const p = body(me)
    if (!p || down(latest.players[me])) return
    const ball = served(c)
    if (ball.h < REACH.trapHeight && apart(ball, p) <= REACH.trap * 0.9 &&
      Math.hypot(ball.du - p.du, ball.dv - p.dv) <= REACH.trapSpeed)
      taken = { tick, from: { u: ball.u, v: ball.v }, heard: newest(latest) }
  }

  // My kick in the air: predicted until answered, then the room's, run ahead.
  function kicked(c) {
    if (flight.acked) return { ball: served(c, flight.lead), from: 'led:' + c.latest.n }
    let { ball, tick } = flight
    while (tick + 1 <= c.tick) {
      ball = stepBall(ball, c.court, c.walls).ball
      tick++
    }
    flight = { ...flight, ball, tick }
    const part = Math.max(0, c.tick - tick) * DT
    return { ball: { ...ball, u: ball.u + ball.du * part, v: ball.v + ball.dv * part }, from: 'kick:' + flight.n }
  }

  function carry(c, slot) {
    const { latest, court, walls, dt } = c
    const team = latest.players[slot].team
    const ball = carried(shown ?? latest.ball, c.body(slot), dt, court, walls, -latest.sides[team])
    return { ball, from: 'carry:' + slot, owner: slot }
  }

  function where(c) {
    const { latest, me, between } = c
    if (flight) return { ...kicked(c), owner: -1 }
    const holder = taken !== null ? me : latest.owner
    if (holder >= 0 && !latest.hands && c.body(holder)) return carry(c, holder)
    if (holder >= 0) return { ball: between, from: 'held', owner: holder }
    return { ball: served(c), from: 'loose:' + latest.n, owner: -1 }
  }

  // Whether the room has called a restart that the screen, a little behind, has
  // not: the ball then waits where it is rather than jumping to the spot ahead
  // of the whistle. My own restart has already moved me to it.
  function early({ latest, me, drawn = latest }) {
    const due = restartOf(latest)
    return Boolean(due) && latest.restart.taker !== me && restartOf(drawn) !== due
  }

  return {
    /** Whether a kick of mine is still being predicted. */
    get kicking() {
      return flight !== null
    },
    /** Send it off at once. `ball` is as struck, at `tick`. */
    kick(ball, n, tick, latest) {
      flight = {
        n, ball, tick: Math.floor(tick), pressed: tick, from: { u: ball.u, v: ball.v },
        heard: newest(latest), acked: false, epoch: 0, lead: 0,
      }
      taken = null
      noTake = tick + again
    },
    /**
     * @param {object} c  latest (frame), tick (room time), dt (s), me (my slot,
     *   -1 for none), body(slot) (a person's {u,v,du,dv,fu,fv}, else null),
     *   between (the ball at the drawn tick), drawn (the frame in force then),
     *   court, walls, lag (ticks)
     * @returns {{ball:object, owner:number}}
     */
    update(c) {
      answer(c)
      take(c)
      if (shown && !flight && early(c)) return { ball: { ...shown, du: 0, dv: 0, dh: 0 }, owner: -1 }
      const { ball, from, owner } = where(c)
      const whistle = restartOf(c.latest)
      if (from.startsWith('carry') || (whistle && whistle !== restart && !flight)) offset = none
      else if (from !== source && shown) {
        const on = aim ?? shown
        offset = {
          u: shown.u + on.du * c.dt - ball.u,
          v: shown.v + on.dv * c.dt - ball.v,
          h: shown.h - ball.h,
        }
      }
      restart = whistle
      source = from
      offset = eased(offset, ball, c.dt)
      aim = ball
      shown = { ...ball, u: ball.u + offset.u, v: ball.v + offset.v, h: ball.h + offset.h }
      return { ball: shown, owner }
    },
    reset() {
      flight = taken = shown = aim = null
      noTake = 0
      wasMine = false
      offset = none
      source = restart = ''
    },
  }
}
