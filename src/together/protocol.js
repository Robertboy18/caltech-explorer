import { courses } from '../gameplay/activities/courses.js'
import { validAct } from '../match/wire.js'
import { areaFor } from '../rules/hide.js'

// Public presentation and wire format shared with the loopback Worker.
// Avatars have assigned names. A room never needs a real name or location.
export const nicknames = [
  'Quasar',
  'Comet',
  'Pulsar',
  'Nebula',
  'Aurora',
  'Eclipse',
  'Meteor',
  'Photon',
]
export const displayName = (player) => player?.alias || nicknames[player?.slot] || 'A visitor'

export function roomAlias(raw) {
  if (typeof raw !== 'string') return
  const alias = raw.trim().normalize('NFKC').replace(/ +/g, ' ')
  if (!alias) return ''
  if (!/^\p{L}[\p{L}\p{M}\d _-]{0,13}$/u.test(alias) || alias.length > 14) return
  const name = alias.toLowerCase()
  if (
    nicknames.some((n) => n.toLowerCase() === name) ||
    ['host', 'you', 'owner', 'system'].includes(name)
  )
    return
  return alias
}
export const colors = [
  '#ff6522',
  '#6089d9',
  '#2d9678',
  '#b07bd3',
  '#d6a044',
  '#be5868',
  '#298b9b',
  '#997062',
]
export const phrases = [
  'Hello!',
  'Follow me',
  'Wait here',
  'Meet at Red Door',
  'Good game!',
  'Look up!',
]
export const reactions = ['👋', '✨', '🎃', '👏']
export const course = [
  // The door centre meets the handrail. Use the walking landing to its east.
  { name: 'Caltech Hall · southwest door', x: -84.25, z: 101.25 },
  { name: 'Fairchild Library · east terrace', x: 55.1, z: 39.27 },
  { name: 'Red Door · north terrace', x: 130.2, z: 22.35 },
  { name: 'Beckman Auditorium · south apron', x: -22, z: -145.5 },
]
export const protocol = 'campus-room-v2'
// Older campus-room-v2 tabs know the dining room and east hall but
// cannot load these later interiors. Gate both join and Catch up.
export const libraryRooms = ['040-1', '040-2', '099-1']
// The Worker and client need one list of optional visits. A client
// echoes the surveys it also understands when it requests Catch up.
const surveys = Object.entries({
  librarySpaces: libraryRooms,
  techHub: ['032-1'],
  castGallery: ['046-1'],
  lloydDining: ['054-1'],
  eastBridge: ['033E'],
})
const flags = new Map(surveys.flatMap(([flag,keys])=>keys.map(key=>[key,flag])))
export const visitFlags = [...surveys.map(([flag])=>flag), 'extendedVisits']
export const surveyFor = room => flags.get(room)

export function bakedVisits(known) {
  return Object.fromEntries(surveys.map(([flag,keys])=>[flag,keys.every(key=>known(key))]))
}

// One survey per building. For East Bridge the main visit is new, too.
// Earlier base visits and the original Bechtel and Hameetman pickers still work.
// Fleming shares one key for both sides of the arches.
export function surveyAccess(features) {
  const access = {}
  for (const [room,flag] of flags)
    access[room.split('-')[0]] = features[flag] === true
  return { access, extendedVisits:features.extendedVisits === true }
}

export const validID = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
export function parseInvite(text) {
  if (typeof text !== 'string') return
  const parts = text.trim().split('.')
  if (parts.length === 2 && parts.every(validID)) return { room: parts[0], key: parts[1] }
}
export function packPose(p) {
  if (
    !p ||
    ![p.x, p.z, p.y, p.yaw, p.pitch].every(Number.isFinite) ||
    ![0, 1, 2].includes(p.mode) ||
    Math.abs(p.x) > 600 ||
    Math.abs(p.z) > 660 ||
    p.y < -50 ||
    p.y > 550 ||
    typeof p.room !== 'string' ||
    !/^[a-z0-9-]{0,44}$/i.test(p.room) ||
    (p.room && (p.mode !== 0 || Math.abs(p.x) > 100 || Math.abs(p.z) > 100))
  )
    return
  const round = (v) => Math.round(v * 100) / 100
  return {
    room: p.room,
    mode: p.mode,
    x: round(p.x),
    z: round(p.z),
    y: round(p.y),
    yaw: round(Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw))),
    pitch: round(Math.max(-1.57, Math.min(1.57, p.pitch))),
    sitting: p.sitting === true,
    // Only on foot outdoors. Older copies drop the field.
    ...(p.crouch === true && !p.room && p.mode === 0 && p.sitting !== true && { crouch: true }),
  }
}
export function nearby(a, b) {
  return !!(a && b && a.room === b.room && Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y) <= 18)
}

export function staleSnapshot(incoming, current) {
  return !!current && incoming.revision < current.revision
}
export function closeMessage(code) {
  return {
    4000: 'You left the room.',
    4003: 'That invitation is closed or unavailable.',
    4004: 'This world was deleted by its owner.',
    4005: 'Room locked. Ask the host to unlock it.',
    4006: 'Room full. All eight places are taken.',
    4007: 'The host removed you and closed the room to new visitors.',
    4008: 'Room version mismatch. Update the simulator and try again.',
    4009: 'Room busy. Try again in a moment.',
    4011: 'Your place expired. Use the invitation to rejoin.',
    4012: 'This world is already open in another window.',
    1009: 'Message too large. Rejoin the room.',
    1007: 'Invalid room message. Reload to reconnect.',
  }[code]
}

const encoder = new TextEncoder()
export function frameFits(raw) {
  return typeof raw === 'string' && raw.length <= 1024 && encoder.encode(raw).length <= 1024
}

const commands = new Set([
  'move',
  'teleport',
  'board',
  'park',
  'activity',
  'ball',
  'object',
  'talk',
  'buddy',
  'environment',
  'start',
  'check',
  'next',
  'press',
  'chat',
  'emote',
  'judge',
  'rename',
  'look',
  'lock',
  'meet',
  'mute',
  'kick',
  'leave',
  'resync',
  'delete',
  'match',
  'tour',
  'phone',
  'heading',
  'race',
  'hide',
])
// Optional flight bends use centimetres. They are checked by the room
// and never repeated in peer messages or persistent world snapshots.
export const maxFlightTurns = 8
export function validTurns(points) {
  return Array.isArray(points) && points.length>0 && points.length<=maxFlightTurns &&
    points.every(p => Array.isArray(p) && p.length===3 && p.every(Number.isSafeInteger) &&
      Math.abs(p[0])<=49500 && p[1]>=-5000 && p[1]<=55000 && p[2]>=-57500 && p[2]<=56100)
}

const positive = (n) => Number.isSafeInteger(n) && n > 0
const within = (n, least, most) => Number.isInteger(n) && n >= least && n <= most
// Soccer matches. Switches are 0 or 1, as booleans have reserved names above.
function validMatch(m) {
  if (m.action === 'act') return validAct(m)
  if (m.action === 'join') return within(m.team, -1, 1)
  if (m.action === 'create')
    return (
      within(m.field, 0, 1) &&
      [2, 3, 5].includes(m.format) &&
      within(m.level, 0, 2) &&
      within(m.minutes, 1, 10) &&
      [m.offside, m.decider, m.walls].every((v) => within(v, 0, 1))
    )
  return ['watch', 'leave', 'start', 'end', 'rematch'].includes(m.action)
}
// The joiner inside a compound emoji, the one hidden character let through.
const joiner = /(?<=\p{Extended_Pictographic}[\u{FE0F}\p{Emoji_Modifier}]{0,2})\u200D(?=\p{Extended_Pictographic})/gu
// Free text anyone may send: short, with no addresses, tags or long numbers.
export function cleanText(raw) {
  if (typeof raw !== 'string') return
  const text = raw.trim()
  if (!text || text.length > 100) return
  if (/[\p{Cc}\p{Cf}<>@]|:\/\/|www\.|(?:\d[ .-]*){7}/iu.test(text.replace(joiner, ''))) return
  return text
}
function validPhone(m) {
  if (m.action === 'toggle') return typeof m.on === 'boolean'
  if (!positive(m.id)) return false
  if (m.action === 'text') return typeof m.text === 'string' && m.text.length <= 200
  return ['invite', 'accept', 'remove', 'block', 'unblock'].includes(m.action)
}
const stopKey = (k) => typeof k === 'string' && /^[a-z0-9-]{1,32}$/.test(k)
// A tour is the Caltech walk or up to twenty stops the host chose.
function validTour(m) {
  if (m.action === 'create') {
    if (m.preset === 'caltech') return m.stops === undefined
    const stops = m.stops
    return m.preset === undefined && Array.isArray(stops) && within(stops.length, 1, 20) &&
      stops.every(stopKey)
  }
  if (m.action === 'lead') return positive(m.id)
  return ['join', 'leave', 'next', 'back', 'pause', 'resume', 'end'].includes(m.action)
}
function validRace(m) {
  if (m.action === 'create') return typeof m.course === 'string' && Object.hasOwn(courses, m.course)
  return ['join', 'leave', 'start', 'cancel'].includes(m.action)
}
function validHide(m) {
  if (m.action === 'create') return typeof m.area === 'string' && !!areaFor(m.area)
  return ['join', 'leave', 'start', 'cancel', 'tag'].includes(m.action)
}
// Check the envelope here. The authoritative handlers separately check the
// game-specific ranges, permissions, distances and occupancy against live state.
export function validCommand(m) {
  if (!m || !commands.has(m.type) || (m.command !== undefined && !positive(m.command))) return false
  for (const key of ['jump', 'yes', 'on', 'next', 'check', 'live', 'pastry'])
    if (key in m && typeof m[key] !== 'boolean') return false
  if (m.type === 'move')
    return (
      positive(m.seq) &&
      !!packPose(m.pose) &&
      (m.via===undefined || (!m.jump && m.pose.mode===1 && !m.pose.sitting && validTurns(m.via))) &&
      (m.pose.sitting === undefined || typeof m.pose.sitting === 'boolean') &&
      (m.pose.crouch === undefined || typeof m.pose.crouch === 'boolean')
    )
  if (m.type === 'teleport')
    return positive(m.seq) && positive(m.id) &&
      visitFlags.every(key => m[key] === undefined || typeof m[key] === 'boolean')
  if (m.type === 'match') return validMatch(m)
  if (m.type === 'tour') return validTour(m)
  if (m.type === 'phone') return validPhone(m)
  if (m.type === 'heading') return m.to === null || stopKey(m.to)
  if (m.type === 'race') return validRace(m)
  if (m.type === 'hide') return validHide(m)
  if (m.type === 'ball')
    return (
      (m.pitch === 0 || m.pitch === 1) &&
      [m.vx, m.vz].every((v) => Number.isFinite(v) && Math.abs(v) <= 25) &&
      Number.isFinite(m.vy) &&
      m.vy >= 0 &&
      m.vy <= 8
    )
  if (m.type === 'meet') return typeof m.on === 'boolean'
  if (m.type === 'judge') return validID(m.serial) && typeof m.yes === 'boolean'
  if (['object', 'activity', 'environment'].includes(m.type)) return typeof m.action === 'string'
  return true
}
