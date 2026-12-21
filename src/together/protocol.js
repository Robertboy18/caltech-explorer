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
  { name: 'Caltech Hall · southwest door', x: -85.25, z: 101.25 },
  { name: 'Fairchild Library · east terrace', x: 55.1, z: 39.27 },
  { name: 'Red Door · north terrace', x: 130.2, z: 22.35 },
  { name: 'Beckman Auditorium · south apron', x: -22, z: -145.5 },
]
export const protocol = 'campus-room-v2'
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
  }
}
export function nearby(a, b) {
  return !!(a && b && a.room === b.room && Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y) <= 18)
}
