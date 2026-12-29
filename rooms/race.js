// Head-to-head races. Everyone moves themselves; the room says who was on the
// line, which gates they have passed and what their time was.
import { courses, radius } from '../src/gameplay/activities/courses.js'

export const countdown = 3000,
  limit = 180000,
  // How long a result stays up.
  shown = 60000

const player = (s, id) => s.players.find((p) => p.id === id)
const near = (pose, [x, z], within) => Math.hypot(pose.x - x, pose.z - z) <= within
const racing = (r, id) => r.entrants.includes(id) && r.time[id] === undefined && !r.out[id]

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
  create(s, p, msg) {
    if ((s.race && !s.race.ended) || !Object.hasOwn(courses, msg.course)) return false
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
    else r.out[p.id] = 'quit'
    return true
  },
  start(s, p, msg, now) {
    const r = s.race
    if (!r || r.go !== null || (p.id !== r.host && p.id !== s.host)) return false
    r.go = now + countdown
    return true
  },
  cancel(s, p) {
    if (!s.race || (p.id !== s.race.host && p.id !== s.host)) return false
    s.race = null
    return true
  },
}

/** @returns {boolean} whether the race changed */
export function raceCommand(s, p, msg, now) {
  return Object.hasOwn(actions, msg.action) && actions[msg.action](s, p, msg, now)
}

/** A jump or a change of floor is not racing. */
export function raceJump(s, p) {
  const r = s.race
  if (r && r.go !== null && !r.ended && r.gate[p.id] !== undefined && racing(r, p.id))
    r.out[p.id] = 'jumped'
}

function referee(s, r, id, now) {
  const p = player(s, id)
  if (!p || p.until) return (r.out[id] = 'left')
  const { mode, start, gates } = courses[r.course]
  const size = radius[mode]
  // The line is looked at as the clock starts.
  if (r.gate[id] === undefined) {
    if (moving(s, p, mode) && near(p.pose, start, size.start)) r.gate[id] = 0
    else r.out[id] = 'start'
    return true
  }
  if (!moving(s, p, mode) || !near(p.pose, gates[r.gate[id]], size.gate)) return false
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
  let changed = false
  for (const id of r.entrants) if (racing(r, id) && referee(s, r, id, now)) changed = true
  if (now - r.go >= limit || !r.entrants.some((id) => racing(r, id))) {
    r.ended = now
    changed = true
  }
  return changed
}

/** Before the start, drop entrants who no longer have a place in the room. */
export function keepRace(s) {
  const r = s.race
  if (!r || r.go !== null) return
  const gone = r.entrants.filter((id) => !player(s, id))
  if (gone.length) s.race = withdraw(r, gone)
}
