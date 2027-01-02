import { newMatch } from '../src/gameplay/soccer.js'
import { createWorld, releaseWorld, worldCommand, disembark } from './world.js'
import { releaseBuddy } from './buddies.js'
import { roomNow, wake, sleep, retention } from './lifetime.js'
import { teammateLanding } from './teleport.js'
import { diningLimit } from '../src/world/fleming/flemingPlan.js'
import { acceptMove, rules } from './motion.js'
import { activityJump, runnerPose } from './activities.js'
import { matchCommand, actCommand, resumeMatch, noteJump } from './match.js'
import { tourCommand, keepTour, passTour } from './tours.js'
import { phoneCommand, keepPhone } from './phone.js'
import { headingCommand } from './heading.js'
import { raceCommand, raceMoved, raceBoarded, keepRace, passRace } from './race.js'
import { parkingSpots } from '../src/gameplay/cartStops.js'
import {
  publicRound,
  forbidden,
  hideCommand,
  roundStep,
  keepHide,
} from './hide.js'
import { secretRound, playing, shows, blank } from './hideView.js'
import {
  course,
  surveyFor,
  nicknames,
  roomAlias,
  colors,
  nearby,
  phrases,
  reactions,
  packPose,
  validID,
  cleanText,
} from '../src/together/protocol.js'
import { puzzles, press, solved } from '../src/rules/stack.js'

// A dropped seat is promised for `grace`, then kept up to `hold` for as long
// as nobody else needs it. Locking a phone is not leaving.
export const grace = 45000
export const hold = 30 * 60000
// Past the promise: the seat may be reclaimed and host controls move on.
const lapsed = (p, now) => !!p.until && now >= p.until - hold + grace
const index = (a, i) => Number.isInteger(i) && i >= 0 && i < a.length
export function lobby(key, wall = Date.now()) {
  return {
    key,
    ownerKey: crypto.randomUUID(),
    world: createWorld(wall),
    revision: 0,
    elapsed: 0,
    host: null,
    serial: 0,
    locked: false,
    meeting: null,
    players: [],
    game: null,
    carts: parkingSpots.map(([x, z, yaw]) => ({ x, z, yaw, driver: null, passenger: null })),
  }
}
function member(p) {
  return { id: p.id, slot: p.slot, look: p.look, quiet: p.quiet }
}
// No resume tickets, room key, review queue or private text on the wire.
// While a round hides people, `viewer` says whose snapshot this is; without
// one, nobody's hiding place is in it.
export function snapshot(s, wall = Date.now(), viewer) {
  const secret = secretRound(s)
  return {
    type: 'state',
    revision: s.revision,
    now: roomNow(s, wall),
    world: s.world,
    host: s.host,
    locked: s.locked,
    meeting: s.meeting ?? null,
    carts: s.carts,
    game: s.game,
    tour: s.tour ?? null,
    race: s.race ?? null,
    hide: publicRound(s.hide),
    players: s.players.map((p) => {
      const known = { ...member(p), alias: p.alias, away: !!p.until, pose: p.until ? null : p.pose }
      // Screens that know nothing of the game show a hidden player as away.
      return !secret || shows(s, viewer, p)
        ? known
        : { ...known, away: true, pose: null, hidden: true }
    }),
  }
}
// Save only lifecycle changes, parked carts and game progress. Latest
// motion and a bounded review request live in the socket attachment.
export function persist(s, wall = Date.now()) {
  return {
    ...s,
    schema: 2,
    checkpointAt: wall,
    players: s.players.map((p) => ({
      ...member(p),
      alias: p.until ? p.alias : undefined,
      command: p.command,
      until: p.until,
      token: p.token,
      owner: p.owner,
      arrived: p.arrived,
      // A round's player keeps their spot, so a return is not a way to jump.
      ...(playing(s, p.id) && { pose: p.pose }),
    })),
  }
}
export function attachment(p) {
  const {
    id,
    pose,
    budget,
    refill,
    chatAt,
    reactionAt,
    pending,
    arrived,
    seq,
    lastMove,
    credit,
    owed,
    recovered,
  } = p
  return {
    tagAt: p.tagAt,
    hidAt: p.hidAt,
    frames: p.frames,
    watch: p.watch,
    command: p.command,
    exiting: p.exiting,
    alias: p.alias,
    renameAt: p.renameAt,
    id,
    pose,
    budget,
    refill,
    chatAt,
    reactionAt,
    pending,
    arrived,
    seq,
    lastMove,
    credit,
    owed,
    recovered,
  }
}
export function restore(s, active, now) {
  if (
    !s ||
    (s.schema != null && ![1, 2].includes(s.schema)) ||
    !Array.isArray(s.players) ||
    !Array.isArray(s.carts) ||
    !validID(s.key)
  )
    return
  const checkpoint = s.checkpointAt ?? now
  s.world ??= createWorld(now)
  // A saved world takes on the collision rules of the room now serving it.
  s.world.motion.rules = rules
  // A world saved before there was soccer still shares its balls.
  s.world.soccer ??= newMatch()
  s.world.football ??= null
  s.revision ??= 0
  s.elapsed ??= 0
  if (active.length) wake(s, now)
  else if (s.since != null) sleep(s, Math.min(now, s.checkpointAt ?? now))
  delete s.checkpointAt
  for (const p of s.players) {
    const live = active.find((v) => v?.id === p.id)
    if (live) {
      Object.assign(p, live, { until: 0 })
      const cart = s.carts.find((c) => c.driver === p.id)
      if (cart && p.pose) park(cart, p.pose)
    }
  }
  for (const p of s.players) if (!p.until && !active.some((v) => v?.id === p.id)) leave(s, p, now)
  for (const c of s.carts) if (c.passenger) copyDriver(s, c)
  // After the dropped have given up their slots, so none is asked to take.
  resumeMatch(s, roomNow(s, now))
  prune(s, now)
  if (!s.players.some((p) => !p.until)) s.expiresAt ??= checkpoint + retention
  return s
}
function designate(s, now) {
  const host = s.players.find((p) => p.id === s.host)
  if (host && !lapsed(host, now)) return
  s.host = (s.players.find((p) => !p.until) ?? host ?? s.players[0])?.id ?? null
}
export function prune(s, now) {
  for (const p of s.players)
    if (p.until && p.until <= now) releaseWorld(s, p, roomNow(s, now), true)
  s.players = s.players.filter((p) => !p.until || p.until > now)
  for (const p of s.players) {
    if (p.pending?.expires <= now) p.pending = null
    // A companion shouldn't wait half an hour for someone who may not return.
    if (lapsed(p, now)) releaseBuddy(s.world.motion, p.id, roomNow(s, now))
  }
  designate(s, now)
  settle(s, now)
}
// Drop what a tour or phone kept about anyone who has lost their place.
function forget(s) {
  keepTour(s)
  keepPhone(s)
  keepRace(s)
  keepHide(s)
}
// A full room takes the seat of whoever has been away the longest.
function reclaim(s, now) {
  const [gone] = s.players.filter((p) => lapsed(p, now)).sort((a, b) => a.until - b.until)
  if (!gone) return
  releaseWorld(s, gone, roomNow(s, now), true)
  s.players = s.players.filter((p) => p !== gone)
  designate(s, now)
  forget(s)
}
export function enter(s, key, token, now, owner = false) {
  if (!validID(key) || key !== s.key) return
  prune(s, now)
  if (token) {
    const p = s.players.find((p) => p.token === token)
    if (!p?.until) return
    p.until = 0
    // The new link holds nothing of who was where.
    blank(s, p.id)
    wake(s, now)
    if (p.owner) {
      // A private draft goes only to the host it was submitted to.
      if (s.host !== p.id) for (const other of s.players) other.pending = null
      s.host = p.id
    } else designate(s, now)
    settle(s, now)
    return p
  }
  if (owner && s.players.some((a) => a.owner && !a.until)) return
  if (owner) {
    for (const other of s.players) if (other.owner) releaseWorld(s, other, roomNow(s, now), true)
    s.players = s.players.filter((a) => !a.owner)
  }
  if (!owner && s.locked) return
  if (s.players.length >= nicknames.length) reclaim(s, now)
  if (s.players.length >= nicknames.length) return
  const slot = nicknames.findIndex((_, n) => !s.players.some((p) => p.slot === n))
  const p = { id: ++s.serial, slot, look: slot, token: crypto.randomUUID(), until: 0, quiet: false }
  wake(s, now)
  p.owner = owner
  s.players.push(p)
  if (owner) {
    for (const other of s.players) other.pending = null
    s.host = p.id
  } else {
    s.host ??= p.id
    designate(s, now)
  }
  settle(s, now)
  return p
}
// Whoever came or went, tours and phones must not keep a place that is gone.
function settle(s, now) {
  forget(s)
  passTour(s, (leader) => lapsed(leader, now))
  passRace(s, (opener) => lapsed(opener, now))
}
function park(cart, pose) {
  cart.x = pose.x
  cart.z = pose.z
  cart.yaw = pose.yaw
}
function copyDriver(s, c) {
  const driver = s.players.find((p) => p.id === c.driver)
  const guest = s.players.find((p) => p.id === c.passenger)
  if (driver?.pose && guest) guest.pose = { ...driver.pose }
}
export function leave(s, p, now, explicit = false) {
  disembark(s, p.id)
  releaseWorld(s, p, roomNow(s, now), explicit)
  // A new link says again whether it shows matches.
  delete p.watch
  blank(s, p.id)
  // A private draft goes only to the host it was submitted to.
  const withdrawn = []
  if (s.host === p.id)
    for (const other of s.players) {
      if (other.pending) withdrawn.push(other.id)
      other.pending = null
    }
  p.pending = null
  if (explicit) {
    s.players = s.players.filter((x) => x.id !== p.id)
    designate(s, now)
    forget(s)
  } else p.until = now + hold
  if (!s.players.some((a) => !a.until)) sleep(s, now)
  return withdrawn
}

// Who hears a line or sees an emote. A round's players hear nothing: it could
// say where someone is.
const audience = (s, p) =>
  s.players.filter((v) => !v.until && !playing(s, v.id) && nearby(p.pose, v.pose)).map((v) => v.id)

function publish(s, p, text) {
  return { event: { type: 'message', id: p.id, text }, to: audience(s, p) }
}

const changed = { save: true }
export function handle(s, p, msg, now) {
  if (!p || p.until || !s.players.includes(p) || !msg || typeof msg.type !== 'string') return
  if (msg.command !== undefined) {
    if (!Number.isSafeInteger(msg.command) || msg.command <= (p.command ?? 0)) {
      // The refusal is still answered with a snapshot, so it is not free.
      p.budget = Math.max(0, (p.budget ?? 26) - 1)
      return
    }
    p.command = msg.command
  }
  // A rider can always release a seat. Once empty this operation is a no-op.
  if (msg.type === 'park') return disembark(s, p.id) ? changed : undefined
  // Kicks and tackles in a match have their own allowance.
  if (msg.type === 'match' && msg.action === 'act')
    return playing(s, p.id) ? undefined : actCommand(s, p, msg, now, roomNow(s, now))
  // Count other commands, including messages rejected below.
  p.budget = Math.min(26, (p.budget ?? 26) + Math.max(0, now - (p.refill ?? now)) * 0.018)
  p.refill = now
  if (p.budget < 1) return
  p.budget--
  const host = s.host === p.id
  const target = s.players.find((v) => v.id === msg.id && v !== p)
  const t = roomNow(s, now)
  if (
    s.world.motion.falls[p.id] &&
    ['object', 'buddy', 'talk', 'board', 'check', 'activity', 'press', 'next', 'ball'].includes(msg.type)
  )
    return
  const answer = forbidden(s, p, msg)
  if (answer !== false) return answer
  switch (msg.type) {
    case 'hide':
      return hideCommand(s, p, msg, t)
    case 'match':
      return matchCommand(s, p, msg, t)
    case 'tour':
      if (!tourCommand(s, p, msg)) return
      // Someone joining may be the first here since the guide lapsed.
      settle(s, now)
      return changed
    case 'phone':
      return phoneCommand(s, p, msg, now)
    case 'race':
      if (!raceCommand(s, p, msg, t)) return
      settle(s, now)
      return changed
    case 'heading':
      return headingCommand(s, p, msg) ? changed : undefined
    case 'buddy':
    case 'talk':
    case 'environment':
    case 'object':
    case 'ball':
    case 'activity':
      if (msg.type === 'activity' && msg.action === 'stack' && s.game?.name === 'lights') {
        const g = s.game
        // The room panel and Campus Games operate the same bank of switches.
        if (msg.next && (!host || (g.done && g.stage + 1 === puzzles.length))) return
        if (!worldCommand(s, p, msg, t, now)) return
        Object.assign(g, s.world.activities.stack)
        g.done = solved(g.stage, g.values)
        g.last = p.id
        return changed
      }
      if (worldCommand(s, p, msg, t, now)) return { world: true }
      return
    case 'teleport': {
      if (!Number.isSafeInteger(msg.seq) || msg.seq <= (p.seq ?? -1)) return
      p.seq = msg.seq
      // An older visitor may have selected this teammate before they
      // entered a floor that the visitor's copy of campus cannot load.
      const room = target?.pose?.room
      const flag = surveyFor(room)
      const unavailable = (flag && msg[flag] !== true) ||
        (room === '057' && target.pose.z > diningLimit && msg.extendedVisits !== true)
      // A round's players neither jump nor are jumped to.
      const pose =
        unavailable || playing(s, p.id) || playing(s, target?.id) ? null : teammateLanding(s, p, target, t)
      if (!pose) return { event: { type: 'teleportError', seq: msg.seq }, to: [p.id] }
      p.pose = pose
      p.arrived = undefined
      noteJump(s, p, t)
      raceMoved(s, p, { jumped: true })
      return {
        event: { type: 'move', id: p.id, pose, jump: true, teleport: msg.seq },
        world: activityJump(s, p, t),
      }
    }
    case 'move': {
      let pose = packPose(msg.pose)
      if (!pose || s.carts.some((c) => c.passenger === p.id)) return
      if (playing(s, p.id)) {
        // In a round a claimed jump is just another step.
        if (roundStep(s, p, pose, t))
          return { event: { type: 'move', id: p.id, pose: p.pose, jump: false }, except: p.id }
        return p.pose
          ? { event: { type: 'correct', seq: msg.seq, pose: p.pose }, to: [p.id] }
          : undefined
      }
      const cart = s.carts.find((c) => c.driver === p.id)
      const was = p.pose
      const jump = msg.jump === true
      const race = !jump && runnerPose(s, p, t)
      if (cart) {
        if (
          jump ||
          pose.mode !== 2 ||
          pose.room ||
          Math.hypot(pose.x - cart.x, pose.z - cart.z) > 12
        )
          return { event: { type: 'correct', seq: msg.seq, pose: p.pose }, to: [p.id] }
      }
      const result = race ? { pose: race } : acceptMove(s, p, pose, t, jump, msg.via)
      if (!result?.pose)
        return was ? { event: { type: 'correct', seq: msg.seq, pose: was }, to: [p.id] } : undefined
      if (result.pose.room && was && !was.room) {
        for (const { buddy } of Object.values(s.world.motion.students))
          if (buddy?.owner === p.id) buddy.goal = { x: was.x, z: was.z }
      }
      pose = p.pose = result.pose
      if (jump || !was || was.room !== pose.room) noteJump(s, p, t)
      if (cart) park(cart, pose)
      if (cart?.passenger) copyDriver(s, cart)
      const jumped = jump || result.jump || !was || was.room !== pose.room
      // A change of mount is a `jump` to the movement code, not to a race.
      raceMoved(s, p, { jumped: jump || !was || was.room !== pose.room, pose })
      const cancelled = jumped && activityJump(s, p, t)
      if (s.game?.name === 'relay') {
        const stop = course[s.game.stamps.length]
        if (jumped || cart || pose.room || pose.mode === 1) p.arrived = undefined
        if (
          stop &&
          !jumped &&
          !cart &&
          !pose.room &&
          pose.mode !== 1 &&
          Math.hypot(pose.x - stop.x, pose.z - stop.z) > 7
        )
          p.arrived = s.game.stamps.length
      }
      return {
        event: { type: 'move', id: p.id, pose, jump: !!jumped },
        except: p.id,
        correct: result.correct,
        world: result.changed || cancelled,
      }
    }
    case 'rename': {
      const alias = roomAlias(msg.name)
      if (alias === (p.alias ?? '')) return
      if (
        alias === undefined ||
        (alias && s.players.some((q) => q.alias?.toLowerCase() === alias.toLowerCase() && q !== p))
      )
        return {
          event: {
            type: 'notice',
            text: 'Choose a unique name starting with a letter, up to 14 characters.',
          },
          to: [p.id],
        }
      if (alias && (p.quiet || p.renameAt > now))
        return {
          event: { type: 'notice', text: 'Name changes are limited. Try later.' },
          to: [p.id],
        }
      if (alias) p.renameAt = now + 5000
      p.alias = alias || undefined
      return changed
    }
    case 'look':
      if (!index(colors, msg.index) || p.look === msg.index) return
      p.look = msg.index
      return changed
    case 'meet': {
      if (!host || typeof msg.on !== 'boolean') return
      if (msg.on) {
        if (!p.pose || p.pose.room) return
        s.meeting = { x: p.pose.x, z: p.pose.z, room: '' }
      } else s.meeting = null
      return changed
    }
    case 'lock':
      if (!host || typeof msg.on !== 'boolean') return
      s.locked = msg.on
      return changed
    case 'mute':
      if (!host || !target || typeof msg.on !== 'boolean') return
      target.quiet = msg.on
      target.pending = null
      return changed
    case 'kick':
      if (!host || !target) return
      s.locked = true
      leave(s, target, now, true)
      return { save: true, kick: target.id }
    case 'board': {
      if (
        !index(s.carts, msg.index) ||
        !p.pose ||
        p.pose.room ||
        p.pose.mode === 1 ||
        s.carts.some((c) => c.driver === p.id || c.passenger === p.id)
      )
        return
      if (s.world.objects.seats[p.id]) return
      const c = s.carts[msg.index]
      if (Math.hypot(p.pose.x - c.x, p.pose.z - c.z) > 4.1) return
      if (msg.seat === 'driver' && !c.driver) {
        p.lastMove = undefined
        p.credit = undefined
        c.driver = p.id
        p.pose = { ...p.pose, x: c.x, z: c.z, yaw: c.yaw, mode: 2, sitting: false }
      } else if (msg.seat === 'passenger' && c.driver && !c.passenger) {
        c.passenger = p.id
        copyDriver(s, c)
      } else return
      p.exiting = false
      p.arrived = undefined
      raceBoarded(s, p)
      return changed
    }
    case 'emote':
    case 'chat': {
      if (p.quiet || !p.pose) return
      if (msg.type === 'emote') {
        if (!index(reactions, msg.index) || p.reactionAt > now) return
        p.reactionAt = now + 1400
        return { event: { type: 'emote', id: p.id, index: msg.index }, to: audience(s, p) }
      }
      if (p.chatAt > now) return
      p.chatAt = now + 2300
      if (index(phrases, msg.phrase)) return publish(s, p, phrases[msg.phrase])
      const text = cleanText(msg.text)
      if (!text) return
      if (host) return publish(s, p, text)
      if (playing(s, s.host))
        return {
          event: { type: 'notice', text: 'The host is playing hide-and-seek. Try after the round.' },
          to: [p.id],
        }
      if (p.pending?.expires > now || !s.players.some((v) => v.id === s.host && !v.until)) return
      const serial = crypto.randomUUID()
      p.pending = { serial, text, expires: now + 30000, pose: p.pose }
      return {
        event: { type: 'review', id: p.id, serial, text, expires: p.pending.expires, ttl: 30000 },
        to: [s.host],
      }
    }
    case 'judge': {
      if (!host || !target?.pending || target.pending.serial !== msg.serial) return
      const request = target.pending
      target.pending = null
      if (
        msg.yes === true &&
        !target.quiet &&
        !target.until &&
        request.expires > now &&
        nearby(target.pose, request.pose)
      )
        return publish(s, target, request.text)
      return { event: { type: 'notice', text: 'Your message was not shared.' }, to: [target.id] }
    }
    case 'start': {
      if (!host) return
      if (msg.game === 'relay') {
        s.game = { name: 'relay', stamps: [], done: false }
        for (const a of s.players) a.arrived = undefined
      } else if (msg.game === 'lights') {
        s.world.activities.stack = { stage: 0, values: [...puzzles[0].initial] }
        s.game = { name: 'lights', ...s.world.activities.stack, done: false }
      } else if (msg.game === null) s.game = null
      else return
      return changed
    }
    case 'press': {
      const g = s.game
      if (g?.name !== 'lights' || g.done || !index(g.values, msg.index)) return
      g.values = press(g.stage, g.values, msg.index)
      g.done = solved(g.stage, g.values)
      g.last = p.id
      s.world.activities.stack = { stage: g.stage, values: g.values }
      if (g.done && g.stage + 1 === puzzles.length)
        s.world.activities.results.stack = { id: p.id, message: 'All houses unlocked!' }
      return changed
    }
    case 'next': {
      const g = s.game
      if (!host || g?.name !== 'lights' || !g.done || g.stage + 1 >= puzzles.length) return
      g.values = [...puzzles[++g.stage].initial]
      s.world.activities.stack = { stage: g.stage, values: g.values }
      g.done = false
      return changed
    }
    case 'check': {
      const g = s.game
      if (
        g?.name !== 'relay' ||
        g.done ||
        p.arrived !== g.stamps.length ||
        !p.pose ||
        p.pose.room ||
        p.pose.mode === 1 ||
        s.carts.some((c) => c.driver === p.id || c.passenger === p.id)
      )
        return
      const stop = course[g.stamps.length]
      if (Math.hypot(stop.x - p.pose.x, stop.z - p.pose.z) > 7) return
      g.stamps.push(p.id)
      g.done = g.stamps.length === course.length
      return changed
    }
  }
}
