import { parkingSpots } from '../src/cartStops.js'
import {
  course,
  nicknames,
  colors,
  nearby,
  phrases,
  reactions,
  packPose,
  validID,
} from '../src/together/protocol.js'
import { puzzles, press, solved } from '../src/rules/stack.js'

export const grace = 45000
const index = (a, i) => Number.isInteger(i) && i >= 0 && i < a.length
export function lobby(key) {
  return {
    key,
    host: null,
    serial: 0,
    locked: false,
    players: [],
    game: null,
    carts: parkingSpots.map(([x, z, yaw]) => ({ x, z, yaw, driver: null, passenger: null })),
  }
}
function member(p) {
  return { id: p.id, slot: p.slot, look: p.look, quiet: p.quiet }
}
// No resume tickets, room key, review queue or private text on the wire.
export function snapshot(s) {
  return {
    type: 'state',
    host: s.host,
    locked: s.locked,
    carts: s.carts,
    game: s.game,
    players: s.players.map((p) => ({
      ...member(p),
      away: !!p.until,
      pose: p.until ? null : p.pose,
    })),
  }
}
// Save only lifecycle changes, parked carts and game progress. Latest
// motion and a bounded review request live in the socket attachment.
export function persist(s) {
  return { ...s, players: s.players.map((p) => ({ ...member(p), until: p.until, token: p.token })) }
}
export function attachment(p) {
  const { id, pose, budget, refill, chatAt, reactionAt, pending } = p
  return { id, pose, budget, refill, chatAt, reactionAt, pending }
}
export function restore(s, active, now) {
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
  prune(s, now)
  return s
}
function designate(s) {
  if (s.players.some((p) => p.id === s.host)) return
  s.host = (s.players.find((p) => !p.until) ?? s.players[0])?.id ?? null
}
export function prune(s, now) {
  s.players = s.players.filter((p) => !p.until || p.until > now)
  for (const p of s.players) if (p.pending?.expires <= now) p.pending = null
  designate(s)
}
export function enter(s, key, token, now) {
  if (!validID(key) || key !== s.key) return
  prune(s, now)
  if (token) {
    const p = s.players.find((p) => p.token === token)
    if (!p?.until) return
    p.until = 0
    return p
  }
  if (s.locked || s.players.length >= nicknames.length) return
  const slot = nicknames.findIndex((_, n) => !s.players.some((p) => p.slot === n))
  const p = { id: ++s.serial, slot, look: slot, token: crypto.randomUUID(), until: 0, quiet: false }
  s.players.push(p)
  s.host ??= p.id
  return p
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
function disembark(s, id) {
  const cart = s.carts.find((c) => c.driver === id || c.passenger === id)
  if (!cart) return false
  if (cart.driver === id) cart.driver = null
  cart.passenger = null
  return true
}
export function leave(s, p, now, explicit = false) {
  disembark(s, p.id)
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
    designate(s)
  } else p.until = now + grace
  return withdrawn
}

function publish(s, p, text) {
  const to = s.players.filter((v) => !v.until && nearby(p.pose, v.pose)).map((v) => v.id)
  return { event: { type: 'message', id: p.id, text }, to }
}

const changed = { save: true }
export function handle(s, p, msg, now) {
  if (!p || p.until || !s.players.includes(p) || !msg || typeof msg.type !== 'string') return
  // A rider can always release a seat. Once empty this operation is a no-op.
  if (msg.type === 'park') return disembark(s, p.id) ? changed : undefined
  // Count other commands, including messages rejected below.
  p.budget = Math.min(26, (p.budget ?? 26) + Math.max(0, now - (p.refill ?? now)) * 0.018)
  p.refill = now
  if (p.budget < 1) return
  p.budget--
  const host = s.host === p.id
  const target = s.players.find((v) => v.id === msg.id && v !== p)
  switch (msg.type) {
    case 'move': {
      const pose = packPose(msg.pose)
      if (!pose || s.carts.some((c) => c.passenger === p.id)) return
      const cart = s.carts.find((c) => c.driver === p.id)
      if (cart) {
        if (pose.mode !== 2 || pose.room || Math.hypot(pose.x - cart.x, pose.z - cart.z) > 12)
          return { event: { type: 'correct', pose: p.pose }, to: [p.id] }
        park(cart, pose)
      }
      p.pose = pose
      if (cart?.passenger) copyDriver(s, cart)
      return { event: { type: 'move', id: p.id, pose }, except: p.id }
    }
    case 'look':
      if (!index(colors, msg.index) || p.look === msg.index) return
      p.look = msg.index
      return changed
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
      const c = s.carts[msg.index]
      if (Math.hypot(p.pose.x - c.x, p.pose.z - c.z) > 4.1) return
      if (msg.seat === 'driver' && !c.driver) {
        c.driver = p.id
        p.pose = { ...p.pose, x: c.x, z: c.z, yaw: c.yaw, mode: 2, sitting: false }
      } else if (msg.seat === 'passenger' && c.driver && !c.passenger) {
        c.passenger = p.id
        copyDriver(s, c)
      } else return
      return changed
    }
    case 'emote':
    case 'chat': {
      if (p.quiet || !p.pose) return
      if (msg.type === 'emote') {
        if (!index(reactions, msg.index) || p.reactionAt > now) return
        p.reactionAt = now + 1400
        return {
          event: { type: 'emote', id: p.id, index: msg.index },
          to: s.players.filter((v) => !v.until && nearby(p.pose, v.pose)).map((v) => v.id),
        }
      }
      if (p.chatAt > now) return
      p.chatAt = now + 2300
      if (index(phrases, msg.phrase)) return publish(s, p, phrases[msg.phrase])
      if (typeof msg.text !== 'string') return
      const text = msg.text.trim()
      if (
        !text ||
        text.length > 100 ||
        /[\p{Cc}\p{Cf}<>@]|:\/\/|www\.|(?:\d[ .-]*){7}/iu.test(text)
      )
        return
      if (host) return publish(s, p, text)
      if (p.pending?.expires > now || !s.players.some((v) => v.id === s.host && !v.until)) return
      const serial = crypto.randomUUID()
      p.pending = { serial, text, expires: now + 30000, pose: p.pose }
      return {
        event: { type: 'review', id: p.id, serial, text, expires: p.pending.expires },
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
      if (msg.game === 'relay') s.game = { name: 'relay', stamps: [], done: false }
      else if (msg.game === 'lights')
        s.game = { name: 'lights', stage: 0, values: [...puzzles[0].initial], done: false }
      else if (msg.game === null) s.game = null
      else return
      return changed
    }
    case 'press': {
      const g = s.game
      if (g?.name !== 'lights' || g.done || !index(g.values, msg.index)) return
      g.values = press(g.stage, g.values, msg.index)
      g.done = solved(g.stage, g.values)
      g.last = p.id
      return changed
    }
    case 'next': {
      const g = s.game
      if (!host || g?.name !== 'lights' || !g.done || g.stage + 1 >= puzzles.length) return
      g.values = [...puzzles[++g.stage].initial]
      g.done = false
      return changed
    }
    case 'check': {
      const g = s.game
      if (
        g?.name !== 'relay' ||
        g.done ||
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
