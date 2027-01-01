// Hide-and-seek, refereed by the room. It says who seeks, puts everyone at the
// start, holds players to walking pace, decides tags and keeps the score. Who
// may be told where the others are is hideView.js's business.
import {
  times,
  areaFor,
  inArea,
  chooseSeekers,
  foundSeek,
  scoreRound,
  quarterName,
  bearingTo,
  inTagReach,
  gait,
} from '../src/rules/hide.js'
import { packPose } from '../src/together/protocol.js'
import spots from './hideSpots.json' with { type: 'json' }
import { ground, arrivalBlock, cannonBase } from './playfield.js'
import { cannonHeight } from './objects.js'
import { follow, onWalkway } from './walkways.js'
import { walkStep, obstructed } from './motion.js'
import { releaseWorld, disembark } from './world.js'
import { tourCommand } from './tours.js'
import { raceCommand } from './race.js'
import { secretRound, playing, seeking, uncaught, inSight, blank, blankAll } from './hideView.js'

// One person can open a round this often.
const every = 10000
// A tag also looks at where each hider was this recently, ms, so that latency
// does not rob a fair one.
const recent = 400
// Over a role's own pace, for rounding and uneven clocks.
const leeway = 1.1
// Metres: past the circle before a step is turned back, and a seeker shifting
// on the spot.
const edge = 1.5,
  shuffle = 0.25
// The room's ground is coarser than the screen's, most of all at a terrace, so
// a claimed height may be any found within two metres, give or take `give`.
const around = [-2, -1, 0, 1, 2],
  give = 0.35
// On a walkway a claim this close to the walked height is the same tread: the
// screen's ground can put a stair's foot a little off the room's.
const stepped = 0.33
// A whistle from this near says so.
const close = 20

const find = (s, id) => s.players.find((p) => p.id === id)
const present = (s, id) => !!find(s, id) && !find(s, id).until
const connected = (s) => s.players.filter((p) => !p.until).map((p) => p.id)
const tell = (to, event, details) => [to, { type: 'hide', event, ...details }]
const note = (to, text) => [to, { type: 'notice', text }]
const refuse = (p, text) => ({ event: { type: 'notice', text }, to: [p.id] })
const centi = (v) => Math.round(v * 100) / 100
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

const shared = [
  'id', 'area', 'host', 'phase', 'until', 'players', 'seekers', 'first', 'found', 'out', 'scores',
]
/** The round as everyone is told it. No position is part of it. */
export const publicRound = (r) => (r ? Object.fromEntries(shared.map((k) => [k, r[k]])) : null)

// What anyone in a round may still ask for: walking, tagging, the room's own
// controls, and whatever only lets go of something.
const allowed = {
  move: () => true,
  hide: () => true,
  park: () => true,
  look: () => true,
  lock: () => true,
  mute: () => true,
  kick: () => true,
  // Refused with the reply a teleport expects (state.js).
  teleport: () => true,
  // Texts are free words; the rest of a phone is not.
  phone: (m) => m.action !== 'text',
  activity: (m) => m.action === 'end',
  object: (m) => m.action === 'stand',
  talk: (m) => m.student === null,
  buddy: (m) => m.student === null,
  tour: (m) => m.action === 'leave',
  race: (m) => m.action === 'leave',
  match: (m) => m.action === 'watch' || m.action === 'leave',
  heading: (m) => m.to === null,
}
// These are sent by walking about, so refusing them aloud would not help.
const unprompted = ['ball', 'check']
// A free name or a meeting pin could point others at a hiding place, even from
// someone who has given up their part.
const revealing = ['rename', 'meet']

/**
 * What a command is answered with if a round does not allow it: false when it
 * is allowed, undefined to drop it quietly, or a notice for the sender.
 */
export function forbidden(s, p, msg) {
  const r = secretRound(s)
  if (!r) return false
  const text = msg.type === 'phone' && msg.action === 'text' && playing(s, msg.id)
  const barred =
    text ||
    (playing(s, p.id) && !allowed[msg.type]?.(msg)) ||
    (revealing.includes(msg.type) && r.players.includes(p.id))
  if (!barred) return false
  return unprompted.includes(msg.type) ? undefined : refuse(p, 'Not during hide-and-seek.')
}

// A height up a Catalina stair or walkway is believed only where the walk from
// the last one leads, and nobody steps off up there: undefined refuses the step.
function footing(old, x, z, y) {
  const walk = follow(old, x, z)
  if (walk) {
    if (walk.upstairs && !walk.on) return
    if (Math.abs(y - walk.y) < stepped && onWalkway(x, z, y)) return centi(y)
    if (walk.upstairs) return centi(walk.y)
  }
  const near = around.flatMap((u) => around.map((v) => ground(x + u, z + v)))
  return centi(Math.max(Math.min(...near) - give, Math.min(Math.max(...near) + give, y)))
}

// The first clear ground outward from a point, in rings.
function nearest(area, x, z, yaw, fits) {
  for (let ring = 0; ring <= 30; ring++) {
    const count = ring ? 6 * ring : 1
    for (let i = 0; i < count; i++) {
      const angle = yaw + (i * 2 * Math.PI) / count
      const at = {
        x: centi(x + 0.9 * ring * Math.sin(angle)),
        z: centi(z - 0.9 * ring * Math.cos(angle)),
      }
      if (inArea(area, at.x, at.z) && !arrivalBlock(at.x, at.z) && fits(at)) return at
    }
  }
}

// A place to stand by a start point: clear of parked carts and of those already
// there, and not the other side of a wall from it.
function stand(area, [x, z, yaw], carts, taken) {
  const open = (v) => carts.every((c) => apart(c, v) > 2.2)
  const anchor = nearest(area, x, z, yaw, open) ?? { x, z }
  const at =
    nearest(
      area, anchor.x, anchor.z, yaw,
      (v) => open(v) && taken.every((o) => apart(o, v) >= 0.8) && !obstructed(anchor, v),
    ) ?? anchor
  taken.push(at)
  return packPose({
    room: '', mode: 0, x: at.x, z: at.z, y: ground(at.x, at.z), yaw, pitch: 0,
  })
}

// Out of carts, seats, conversations and other games.
function free(s, p, now) {
  disembark(s, p.id)
  releaseWorld(s, p, now, true)
  tourCommand(s, p, { action: 'leave' })
  raceCommand(s, p, { action: 'leave' }, now)
  p.pending = null
  p.arrived = undefined
}

// Start hiding, if two or more are still here. Returns where each was put.
function begin(s, r, now) {
  const players = r.players.filter((id) => present(s, id))
  if (players.length < 2) return
  const turns = s.hideTurns ?? {}
  const seekers = chooseSeekers(players, turns)
  s.hideTurns = { ...turns, ...Object.fromEntries(seekers.map((id) => [id, (turns[id] ?? 0) + 1])) }
  Object.assign(r, {
    players, seekers, first: [...seekers], away: {}, phase: 'hiding', until: now + times.hiding,
  })
  blankAll(s)
  const members = players.map((id) => find(s, id))
  for (const p of members) free(s, p, now)
  const area = areaFor(r.area)
  const { base, gather } = spots.areas[r.area]
  const taken = []
  return members.map((p) => {
    // A move from wherever they were must not count as a landing.
    delete p.exiting
    p.pose = stand(area, seekers.includes(p.id) ? base : gather, s.carts, taken)
    Object.assign(p, { lastMove: now, credit: undefined, trail: undefined, tagAt: undefined })
    return tell([p.id], 'place', { pose: p.pose })
  })
}

function cancel(s) {
  s.hide = null
  blankAll(s)
}

// Time up, everyone found or nobody left to seek: all is shown and scored.
function reveal(s, r, now) {
  const players = r.players.filter((id) => !r.out[id])
  // A room that slept past the end scores no more than the round's length.
  const end = Math.min(now, r.until)
  r.scores = scoreRound({ players, first: r.first, found: r.found, seekFrom: r.seekFrom, end })
  Object.assign(r, { phase: 'reveal', until: now + times.reveal })
  blankAll(s)
}

// Mark out those who have gone. A dropped link has `times.away` to come back.
function muster(s, r, now) {
  let changed = false
  for (const id of r.players) {
    if (r.out[id]) continue
    const p = find(s, id)
    if (p && !p.until) delete r.away[id]
    else if (!p || now - (r.away[id] ??= now) >= times.away) {
      r.out = { ...r.out, [id]: p ? 'away' : 'left' }
      changed = true
    }
  }
  return changed
}

// To the nearest eighth of a turn: enough to set off by, too little to fix a
// place from two spots.
const eighth = (angle) => Math.round(angle / (Math.PI / 4)) * (Math.PI / 4)

// The quarter hint and the whistles, told to seekers only.
function clues(s, r, seekers, hiders, now) {
  const heard = hiders.map((id) => find(s, id)).filter((p) => p && !p.until && p.pose)
  const one = heard[Math.floor(Math.random() * heard.length)]
  const mail = []
  if (r.hintAt != null && now >= r.hintAt) {
    r.hintAt = null
    if (one)
      mail.push(
        tell(seekers, 'hint', { quarter: quarterName(areaFor(r.area), one.pose.x, one.pose.z) }),
      )
  }
  if (now >= r.whistleAt) {
    r.whistleAt = now + times.whistleEvery
    for (const id of seekers) {
      const from = find(s, id)?.pose
      if (!one || !from) continue
      const bearing = eighth(bearingTo(from, one.pose))
      mail.push(tell([id], 'whistle', { bearing, near: apart(from, one.pose) <= close }))
    }
  }
  return mail
}

/**
 * Move the round on to room time `now`.
 * @returns {{changed: boolean, mail: [number[], object][]}} changed: the room
 *   must send a new snapshot. mail: private messages to send after it.
 */
export function hideTick(s, now) {
  const r = s.hide
  const quiet = { changed: false, mail: [] }
  if (!r) return quiet
  const stale = !!r.stale
  delete r.stale
  const done = (mail = []) => ({ changed: true, mail })
  if (r.phase === 'lobby') {
    if (now < r.until) return { changed: stale, mail: [] }
    const mail = begin(s, r, now)
    if (mail) return done(mail)
    cancel(s)
    return done([note(r.players, 'Hide-and-seek needs two players.')])
  }
  if (r.phase === 'reveal' || r.phase === 'ended') {
    if (now < r.until) return { changed: stale, mail: [] }
    if (r.phase === 'ended') s.hide = null
    else Object.assign(r, { phase: 'ended', until: now + times.shown })
    return done()
  }
  const gone = muster(s, r, now)
  const left = r.players.filter((id) => !r.out[id])
  const seekers = left.filter((id) => r.seekers.includes(id))
  const hiders = left.filter((id) => !r.seekers.includes(id) && !r.found[id])
  if (!seekers.length || !hiders.length) {
    if (r.phase === 'seeking') {
      reveal(s, r, now)
      return done()
    }
    cancel(s)
    return done([note(left, 'Hide-and-seek was called off: too few players are left.')])
  }
  if (now >= r.until) {
    if (r.phase === 'hiding')
      Object.assign(r, {
        phase: 'seeking',
        until: now + times.seeking,
        seekFrom: now,
        hintAt: now + times.quarterHint,
        whistleAt: now + times.whistleFrom,
      })
    else reveal(s, r, now)
    return done()
  }
  const mail = r.phase === 'seeking' ? clues(s, r, seekers, hiders, now) : []
  return { changed: stale || gone, mail }
}

// Where a hider is, and was in the last moments.
const lately = (q, now) =>
  q.pose
    ? [q.pose, ...(q.trail ?? []).filter((o) => o.until > now - recent).map((o) => o.pose)]
    : []

const actions = {
  create(s, p, msg, now) {
    // A round puts a card in front of everyone, as a chat line would.
    if (p.quiet) return refuse(p, 'Muted players cannot start hide-and-seek.')
    if (s.hide && s.hide.phase !== 'ended') return refuse(p, 'A round is already on.')
    if (p.hidAt > now) return refuse(p, 'Wait a moment before starting another round.')
    if (!areaFor(msg.area)) return
    p.hidAt = now + every
    s.hideSerial = (s.hideSerial ?? 0) + 1
    s.hide = {
      id: s.hideSerial,
      area: msg.area,
      host: p.id,
      phase: 'lobby',
      until: now + times.lobby,
      players: [p.id],
      seekers: [],
      first: [],
      found: {},
      out: {},
      scores: {},
    }
    return { save: true }
  },
  join(s, p) {
    const r = s.hide
    if (r?.phase !== 'lobby') return refuse(p, 'There is no round to join.')
    if (r.players.includes(p.id)) return
    r.players = [...r.players, p.id]
    return { save: true }
  },
  leave(s, p) {
    const r = s.hide
    if (!r?.players.includes(p.id) || r.out[p.id]) return
    if (r.phase === 'lobby') withdraw(s, [p.id])
    else if (secretRound(s)) {
      r.out = { ...r.out, [p.id]: 'left' }
      blank(s, p.id)
    } else return
    return { save: true }
  },
  start(s, p, msg, now) {
    const r = s.hide
    if (r?.phase !== 'lobby' || (p.id !== r.host && p.id !== s.host)) return
    const mail = begin(s, r, now)
    return mail ? { save: true, mail } : refuse(p, 'Hide-and-seek needs two players.')
  },
  cancel(s, p) {
    const r = s.hide
    // Once others are playing, only the room's host can call it off.
    if (!r || r.phase === 'ended' || (p.id !== s.host && (p.id !== r.host || r.phase !== 'lobby')))
      return
    cancel(s)
    return { save: true }
  },
  tag(s, p, msg, now) {
    const r = s.hide
    if (r?.phase !== 'seeking' || !seeking(s, p.id) || !p.pose || p.tagAt > now) return
    let hit,
      least = Infinity
    for (const id of r.players) {
      const target = find(s, id)
      // Nobody with a dropped link is on a screen to be tagged.
      if (!uncaught(s, id) || !target || target.until) continue
      for (const spot of lately(target, now)) {
        const d = apart(spot, p.pose)
        if (d < least && inTagReach(p.pose, spot) && inSight(s, p.pose, spot)) {
          hit = id
          least = d
        }
      }
    }
    if (hit === undefined) {
      p.tagAt = now + times.missWait
      return { mail: [tell([p.id], 'miss')] }
    }
    r.found = { ...r.found, [hit]: { by: p.id, at: now } }
    if (foundSeek(r.players.length)) {
      r.seekers = [...r.seekers, hit]
      // A new seeker is shown only what a seeker may be.
      blank(s, hit)
    }
    return { save: true, mail: [tell(connected(s), 'found', { id: hit, by: p.id })] }
  },
}

/** @returns {{save?: boolean, mail?: [number[], object][], event?: object} | undefined} */
export function hideCommand(s, p, msg, now) {
  if (Object.hasOwn(actions, msg.action)) return actions[msg.action](s, p, msg, now)
}

/**
 * A step by someone in a round. Whatever their screen claims, they walk: no
 * jumps, mounts, flight or rooms, at their role's pace, inside the circle.
 * @returns {boolean} whether it was taken as `p.pose`
 */
export function roundStep(s, p, pose, now) {
  const r = s.hide
  const old = p.pose
  if (!old || pose.room || pose.mode !== 0 || pose.sitting) return false
  const area = areaFor(r.area)
  const past = (at) => Math.hypot(at.x - area.x, at.z - area.z)
  if (past(pose) > area.r + edge && past(pose) > past(old)) return false
  const y = footing(old, pose.x, pose.z, pose.y)
  if (y === undefined) return false
  let next = { ...pose, y }
  if (r.phase === 'hiding' && r.seekers.includes(p.id)) {
    // Blindfolded and still. Keep the old spot, so small shifts never add up.
    if (apart(old, pose) > shuffle) return false
    next = { ...next, x: old.x, y: old.y, z: old.z }
    p.lastMove = now
  } else {
    const role = r.seekers.includes(p.id) ? gait.run : gait.walk
    const pace = old.crouch && pose.crouch ? gait.crouch : role
    if (!walkStep(s, p, next, now, pace * leeway)) return false
    const deck = cannonHeight(s, next, now)
    if (deck != null) next = { ...next, y: cannonBase + deck }
  }
  p.trail = [...(p.trail ?? []).filter((o) => o.until > now - recent), { pose: old, until: now }]
  p.pose = next
  return true
}

/** What a link that has just returned to a round is told: where it stands. */
export function placement(s, p) {
  return playing(s, p.id) && p.pose ? [tell([p.id], 'place', { pose: p.pose })] : []
}

// Before the start, whoever leaves gives up their place altogether.
function withdraw(s, gone) {
  const r = s.hide
  const players = r.players.filter((id) => !gone.includes(id))
  if (!players.length) return cancel(s)
  r.players = players
  if (!players.includes(r.host)) r.host = players[0]
}

/** Drop anyone who no longer has a place in the room. */
export function keepHide(s) {
  const r = s.hide
  if (!r) return
  const gone = r.players.filter((id) => !find(s, id) && !r.out[id])
  if (!gone.length) return
  if (r.phase === 'lobby') return withdraw(s, gone)
  if (!secretRound(s)) return
  r.out = { ...r.out, ...Object.fromEntries(gone.map((id) => [id, 'left'])) }
  // The next tick looks at who is left, and tells the room.
  r.stale = true
}

