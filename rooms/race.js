// Head-to-head races. Everyone moves themselves; the room says who was on the
// line, which gates they have passed and what their time was.
import { courses, radius, onStart } from '../src/gameplay/activities/courses.js'

export const countdown = 3000,
  limit = 180000,
  // How long a result stays up.
  shown = 60000,
  // One person can open a race this often.
  every = 10000,
  // A shoot-out round with no ball thrown for this long is over.
  unshot = 30000,
  // A station nobody takes for this long is not being waited for.
  noShow = 90000
// Further than anyone gets between two looks; a longer hop is not a path taken.
const stride = 30

const player = (s, id) => s.players.find((p) => p.id === id)
const near = (pose, [x, z], within) => Math.hypot(pose.x - x, pose.z - z) <= within
const racing = (r, id) => r.entrants.includes(id) && r.time[id] === undefined && !r.out[id]

// Whether the way from one look to the next went within `within` of `at`.
function passed([ax, az], { x, z }, [gx, gz], within) {
  const [dx, dz] = [x - ax, z - az]
  const along = Math.max(0, Math.min(1, ((gx - ax) * dx + (gz - az) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(ax + dx * along - gx, az + dz * along - gz) <= within
}

function moving(s, p, mode) {
  if (!p.pose || p.pose.room) return false
  const driving = s.carts.some((c) => c.driver === p.id)
  if (mode === 'cart') return driving
  if (driving || s.carts.some((c) => c.passenger === p.id)) return false
  return p.pose.mode === (mode === 'bike' ? 2 : 0)
}

// Before the start, whoever leaves gives up their place altogether.
function withdraw(r, gone) {
  const entrants = r.entrants.filter((id) => !gone.includes(id))
  if (!entrants.length) return null
  return { ...r, entrants, host: entrants.includes(r.host) ? r.host : entrants[0] }
}

const actions = {
  create(s, p, msg, now) {
    // A race puts a card in front of everyone, as a chat line would.
    if (p.quiet || p.racedAt > now) return false
    if ((s.race && !s.race.ended) || !Object.hasOwn(courses, msg.course)) return false
    p.racedAt = now + every
    s.raceSerial = (s.raceSerial ?? 0) + 1
    s.race = {
      id: s.raceSerial,
      course: msg.course,
      host: p.id,
      entrants: [p.id],
      go: null,
      gate: {},
      time: {},
      out: {},
    }
    return true
  },
  join(s, p) {
    const r = s.race
    if (!r || r.go !== null || r.entrants.includes(p.id)) return false
    r.entrants = [...r.entrants, p.id]
    return true
  },
  leave(s, p) {
    const r = s.race
    if (!r || r.ended || !racing(r, p.id)) return false
    if (r.go === null) s.race = withdraw(r, [p.id])
    else {
      r.out[p.id] = 'quit'
      // Others are waiting for the one station of a shoot-out.
      if (courses[r.course].mode === 'hoops' && s.world.activities.hoops?.id === p.id)
        s.world.activities.hoops = null
    }
    return true
  },
  start(s, p, msg, now) {
    const r = s.race
    if (!r || r.go !== null || (p.id !== r.host && p.id !== s.host)) return false
    r.go = now + countdown
    return true
  },
  cancel(s, p) {
    const r = s.race
    // Once others are running, only the room's host can call it off.
    const underway = r && r.go !== null && !r.ended
    if (!r || (p.id !== s.host && (underway || p.id !== r.host))) return false
    s.race = null
    return true
  },
}

/** @returns {boolean} whether the race changed */
export function raceCommand(s, p, msg, now) {
  return Object.hasOwn(actions, msg.action) && actions[msg.action](s, p, msg, now)
}

/**
 * A jump, a change of floor, flight, or wheels in a foot race ends that run.
 * Falling off a bike and getting back on does not. The next tick tells the room.
 */
export function raceMoved(s, p, { jumped, pose = p.pose }) {
  const r = s.race
  if (!r || r.go === null || r.ended || r.gate[p.id] === undefined || !racing(r, p.id)) return
  // Jumping to the gym is part of a shoot-out.
  if (courses[r.course].mode === 'hoops') return
  if (!jumped && pose.mode !== 1 && !(courses[r.course].mode === 'walk' && pose.mode === 2)) return
  r.out[p.id] = 'jumped'
  r.stale = true
}

/** Taking a cart is fine in a cart race and the end of any other. */
export function raceBoarded(s, p) {
  if (s.race && courses[s.race.course].mode !== 'cart') raceMoved(s, p, { jumped: true })
}

// Scores arrive from the station as rounds close; here they are only entered.
function shotsFor(s, r, id) {
  if (r.gate[id] !== undefined) return false
  r.gate[id] = 0
  return true
}

/** The shoot-out being shot, or about to be. */
export function shootingOut(s) {
  const r = s.race
  return r && r.go !== null && !r.ended && courses[r.course].mode === 'hoops' ? r : null
}

/** While a shoot-out is on, the one station is for those still to shoot. */
export function mayShoot(s, id, now) {
  const r = shootingOut(s)
  return !r || (now >= r.go && racing(r, id))
}

/**
 * A round at the station is closing, for whatever reason. In a shoot-out it is
 * that visitor's score once a ball has been thrown, or if they sat on it.
 */
export function roundOver(s, round, now, sat) {
  const r = shootingOut(s)
  if (!r || round.start < r.go || !racing(r, round.id)) return
  r.taken = true
  delete r.due
  if (!sat && !round.count && !round.ball) {
    // Given up without a throw. Starting again does not renew the allowance.
    const held = (r.held?.[round.id] ?? 0) + (now - round.start)
    r.held = { ...r.held, [round.id]: held }
    if (held < unshot) return
  }
  r.time[round.id] = round.points + Number(round.ball?.swish ?? false)
  r.stale = true
}

// The wait for the next to shoot. Once the station has stood free long enough,
// those still to shoot are not coming. The first is given longer, to get there.
function abandoned(s, r, now) {
  if (s.world.activities.hoops) {
    const waiting = r.due !== undefined
    r.taken = true
    delete r.due
    return waiting
  }
  if (r.due === undefined) r.due = now + (r.taken ? noShow : limit)
  else if (now < r.due) return false
  else for (const id of r.entrants) if (racing(r, id)) r.out[id] = 'noshow'
  return true
}

function referee(s, r, id, now) {
  const p = player(s, id)
  if (!p || p.until) return (r.out[id] = 'left')
  const { mode, gates } = courses[r.course]
  if (mode === 'hoops') return shotsFor(s, r, id)
  const size = radius[mode]
  const from = p.raceAt
  p.raceAt = p.pose && [p.pose.x, p.pose.z]
  // The line is looked at as the clock starts. A rider just knocked off counts.
  if (r.gate[id] === undefined) {
    const fallen = mode !== 'cart' && !!s.world.motion.falls[id]
    if ((fallen || moving(s, p, mode)) && onStart(courses[r.course], p.pose)) r.gate[id] = 0
    else r.out[id] = 'start'
    return true
  }
  const gate = gates[r.gate[id]]
  if (!moving(s, p, mode)) return false
  const walked = from && near(p.pose, from, stride)
  if (!(walked ? passed(from, p.pose, gate, size.gate) : near(p.pose, gate, size.gate))) return false
  r.gate[id]++
  if (r.gate[id] === gates.length) r.time[id] = now - r.go
  return true
}

/** @returns {boolean} whether the race changed */
export function raceTick(s, now) {
  const r = s.race
  if (!r) return false
  if (r.ended) {
    if (now - r.ended < shown) return false
    s.race = null
    return true
  }
  if (r.go === null || now < r.go) return false
  let changed = !!r.stale
  delete r.stale
  // A round begun before the start cannot count, and would only be in the way.
  const held = shootingOut(s) && s.world.activities.hoops
  if (held && held.start < r.go) {
    s.world.activities.hoops = null
    changed = true
  }
  for (const id of r.entrants) if (racing(r, id) && referee(s, r, id, now)) changed = true
  if (courses[r.course].mode === 'hoops' && abandoned(s, r, now)) changed = true
  // A shoot-out takes turns, after a trip to the gym.
  const long = courses[r.course].mode === 'hoops' ? 2 * limit : limit
  if (now - r.go >= long || !r.entrants.some((id) => racing(r, id))) {
    // A round still being shot when time runs out counts for what it has.
    const open = shootingOut(s) && s.world.activities.hoops
    if (open) roundOver(s, open, now)
    r.ended = now
    changed = true
  }
  return changed
}

/** An open race whose starter has been away too long passes to someone here. */
export function passRace(s, lapsed) {
  const r = s.race
  if (!r || r.go !== null) return
  const opener = player(s, r.host)
  if (opener && !lapsed(opener)) return
  const next = r.entrants.find((id) => player(s, id) && !player(s, id).until)
  if (next !== undefined && next !== r.host) s.race = { ...r, host: next }
}

/** Before the start, drop entrants who no longer have a place in the room. */
export function keepRace(s) {
  const r = s.race
  if (!r || r.go !== null) return
  const gone = r.entrants.filter((id) => !player(s, id))
  if (gone.length) s.race = withdraw(r, gone)
}
