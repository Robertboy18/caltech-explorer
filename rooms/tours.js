// Hosted walking tours. The room keeps the route, who is along and who is at
// the current stop; everyone walks there themselves.
import stops from '../src/gameplay/tours/stops.json' with { type: 'json' }
import { caltechWalk } from '../src/gameplay/tours/preset.js'

// Metres from a stop's door or viewpoint that count as being there. Leaving
// takes a little further, so someone at the edge is not counted in and out.
export const reach = 8
const stay = reach + 3

const player = (s, id) => s.players.find((p) => p.id === id)
const present = (s, id) => !!player(s, id) && !player(s, id).until

// Who leads next: the room's host if along, else the first member still here.
function successor(s, members) {
  if (members.includes(s.host) && present(s, s.host)) return s.host
  return members.find((id) => present(s, id)) ?? members[0]
}

function without(s, tour, gone) {
  const members = tour.members.filter((id) => !gone.includes(id))
  if (!members.length) return null
  return {
    ...tour,
    leader: gone.includes(tour.leader) ? successor(s, members) : tour.leader,
    members,
    here: tour.here.filter((id) => !gone.includes(id)),
  }
}

function chosen(msg) {
  if (msg.preset === 'caltech') return caltechWalk
  if (msg.stops?.every((key) => Object.hasOwn(stops, key))) return msg.stops
}

function create(s, p, msg) {
  const route = s.host === p.id && !s.tour && chosen(msg)
  if (!route) return false
  s.tourSerial = (s.tourSerial ?? 0) + 1
  s.tour = {
    id: s.tourSerial,
    leader: p.id,
    stops: [...route],
    index: 0,
    paused: false,
    members: [p.id],
    here: [],
  }
  return true
}

// What each command changes, or nothing if this visitor may not do it.
const changes = {
  join: (s, t, p) => !t.members.includes(p.id) && { ...t, members: [...t.members, p.id] },
  leave: (s, t, p) => t.members.includes(p.id) && without(s, t, [p.id]),
  next: (s, t, p) => step(t, p, 1),
  back: (s, t, p) => step(t, p, -1),
  pause: (s, t, p) => t.leader === p.id && !t.paused && { ...t, paused: true },
  resume: (s, t, p) => t.leader === p.id && t.paused && { ...t, paused: false },
  lead: (s, t, p, msg) =>
    (t.leader === p.id || s.host === p.id) &&
    msg.id !== t.leader &&
    t.members.includes(msg.id) &&
    present(s, msg.id) && { ...t, leader: msg.id },
  end: (s, t, p) => (t.leader === p.id || s.host === p.id ? null : false),
}

function step(tour, p, by) {
  const index = tour.index + by
  if (tour.leader !== p.id || tour.paused || index < 0 || index >= tour.stops.length) return false
  return { ...tour, index, here: [] }
}

/** @returns {boolean} whether the tour changed */
export function tourCommand(s, p, msg) {
  if (msg.action === 'create') return create(s, p, msg)
  if (!s.tour || !Object.hasOwn(changes, msg.action)) return false
  const next = changes[msg.action](s, s.tour, p, msg)
  if (next === false) return false
  s.tour = next
  return true
}

// Rooms the simulator names apart from their directory number.
// Tolman-Bacher shares its directory number with the Keck Center, which owns
// that room.
const named = { ramo: ['ramo'], athenaeum: ['061', 'einstein'], 'building-tolman': [] }

// On foot or wheels by the stop, or inside its building. Flyers are passing.
function atStop(p, key, stop, within) {
  const pose = p.pose
  if (!pose || p.until) return false
  if (pose.room)
    return (named[key] ?? (stop.code ? [stop.code] : [])).some(
      (room) => pose.room === room || pose.room.startsWith(room + '-'),
    )
  return pose.mode !== 1 && stop.at.some(([x, z]) => Math.hypot(pose.x - x, pose.z - z) <= within)
}

/** Count who is at the current stop. @returns {boolean} whether that changed */
export function tourTick(s) {
  const t = s.tour
  if (!t) return false
  const key = t.stops[t.index]
  const stop = stops[key]
  const here = stop
    ? t.members.filter(
        (id) => player(s, id) && atStop(player(s, id), key, stop, t.here.includes(id) ? stay : reach),
      )
    : []
  if (here.length === t.here.length && here.every((id, i) => id === t.here[i])) return false
  s.tour = { ...t, here }
  return true
}

/** Drop members who no longer have a place in the room. */
export function keepTour(s) {
  if (!s.tour) return
  const gone = s.tour.members.filter((id) => !player(s, id))
  if (gone.length) s.tour = without(s, s.tour, gone)
}

/** A leader who has been away too long hands the tour to someone here. */
export function passTour(s, lapsed) {
  const t = s.tour
  if (!t) return
  const leader = player(s, t.leader)
  if (leader && !lapsed(leader)) return
  const next = t.members.find((id) => present(s, id))
  if (next !== undefined && next !== t.leader) s.tour = { ...t, leader: next }
}
