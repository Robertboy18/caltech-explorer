import { spaceAt } from '../interiors/buildingSpaces.js'
const range = { x: 495, z: 575, alt: 190, pitch: 1.46 }

// Campus metres to WGS84, the inverse of scripts/campus.py.
export const latLon = (x, z) => [34.1377 - z / 110935, x / 92240 - 118.1253]

function turnAngle(value, digits) {
  const turn = Math.atan2(Math.sin(value), Math.cos(value))
  // A rounded half turn like 3.141593 exceeds π. Keep it on the same
  // side of the wrap so the next report produces the identical link.
  const limit = Math.floor(Math.PI * 10 ** digits) / 10 ** digits
  return Math.max(-limit, Math.min(limit, turn))
}

/**
 * @typedef {{x:number,z:number,yaw:number,pitch:number,alt:number,mode:number,firstPerson?:boolean,orbit?:number,seat?:{x:number,z:number},cart?:boolean,deck?:number}} OutdoorView
 * @typedef {{x:number,z:number,yaw:number,pitch:number,room:string,entry:string,seat?:{x:number,z:number}}} IndoorView
 *
 * A link that returns to one exact view of the simulator.
 * @param {string} base page address without a fragment
 * @param {OutdoorView|IndoorView} view
 * @param {boolean} [exact] keep every centimetre of an outdoor standing point
 * @returns {string}
 */
export function viewLink(base, view, exact) {
  const { x, z, yaw, pitch } = view
  if ('room' in view) {
    const { room, entry, seat } = view
    // Keep the standing point separate from the seat so standing up is safe.
    const pose = [x, z, turnAngle(yaw, 8), pitch]
    if (seat) pose.push(seat.x, seat.z)
    return `${base.split('#')[0]}#room=${room},${entry},${pose.map(v => v.toFixed(8)).join(',')}`
  }
  const { alt, mode } = view
  const seat = mode === 0 && view.seat
  const cart = mode === 2 && view.cart
  // An extra few centimetres can put a standing point across an armrest or
  // change which chair the player can reach. In flight the same rounding
  // can move a clear pose across a wall or an eave.
  const deck = mode !== 1 && !seat && !cart && view.deck
  const fine = exact || seat || cart || view.deck !== undefined
  const pos = fine || mode === 1 ? 6 : 1, angle = fine ? 6 : 2
  const pose = [x.toFixed(pos), z.toFixed(pos), turnAngle(yaw, angle).toFixed(angle),
    pitch.toFixed(angle), alt.toFixed(mode === 1 ? 6 : 1), mode]
  const orbit = mode === 2 && view.orbit ? turnAngle(view.orbit, cart ? 6 : 3) : 0
  if (mode !== 1 && (view.firstPerson || orbit || seat || cart || deck)) pose.push(view.firstPerson ? 'first' : 'follow')
  if (seat) pose.push('seat', seat.x.toFixed(6), seat.z.toFixed(6))
  else if (cart) pose.push('cart', orbit.toFixed(6))
  else {
    if (deck) pose.push('deck', deck)
    if (orbit) pose.push(orbit.toFixed(3))
  }
  return `${base.split('#')[0]}#at=${pose.join(',')}`
}

/**
 * Read a link from viewLink. Anything malformed or off the map is refused.
 * @param {string} hash
 * @returns {OutdoorView|IndoorView|undefined}
 */
export function parseView(hash) {
  if (hash.startsWith('#room=')) {
    if (hash.length > 160) return
    const [room, entry, ...pose] = hash.slice(6).split(',')
    if (!/^[a-zA-Z0-9-]{1,24}$/.test(room) || !entry) return
    if (entry !== 'main' && !(
      (/^043(?:-[b12])?$/.test(room) && entry === 'west') ||
      (spaceAt(room)?.code === '051' && entry === 'patio') ||
      (room === '052' && entry === 'porch') ||
      (room === '053' && entry === 'court') ||
      (room === 'ramo' && entry === 'east')
    )) return
    if (![4, 6].includes(pose.length) || pose.some(v => !/^-?\d+(\.\d+)?$/.test(v) || Math.abs(+v) > 100)) return
    const [x, z, yaw, pitch, sx, sz] = pose.map(Number)
    if (Math.abs(yaw) > Math.PI + 1e-8 || Math.abs(pitch) > range.pitch) return
    return { room, entry, x, z, yaw, pitch, seat: sx === undefined ? undefined : { x: sx, z: sz } }
  }
  if (!hash.startsWith('#at=') || hash.length > 160) return
  const parts = hash.slice(4).split(',')
  if (parts.length > 10) return
  const [camera, look, ...target] = parts.splice(6)
  if (camera !== undefined && camera !== 'first' && !(camera === 'follow' && look)) return
  if (parts.length !== 6 || parts.some((v) => !/^-?\d+(\.\d+)?$/.test(v))) return
  const [x, z, yaw, pitch, alt, mode] = parts.map(Number)
  if (Math.abs(x) > range.x || Math.abs(z) > range.z || ![0, 1, 2].includes(mode)) return
  const up = mode === 1 ? Math.PI / 2 : range.pitch
  if (Math.abs(yaw) > Math.PI + 0.01 || pitch < -range.pitch || pitch > up || alt < 0 || alt > range.alt) return
  if (camera && mode === 1) return
  const view = { x, z, yaw, pitch, alt, mode }
  if (camera === 'first') view.firstPerson = true
  if (look === 'seat') {
    if (mode !== 0 || target.length !== 2 || target.some(v => !/^-?\d+(\.\d+)?$/.test(v))) return
    const [sx, sz] = target.map(Number)
    if (Math.abs(sx) > range.x || Math.abs(sz) > range.z || Math.hypot(sx - x, sz - z) > 1.651) return
    view.seat = { x: sx, z: sz }
  } else if (look === 'deck') {
    if (!/^[12]$/.test(target[0]) || target.length !== 1 && mode !== 2) return
    view.deck = +target[0]
    if (target.length === 2) {
      if (!/^-?\d+(\.\d+)?$/.test(target[1]) || Math.abs(+target[1]) > Math.PI + .0005) return
      view.orbit = +target[1]
    }
  } else if (look !== undefined) {
    const cart = look === 'cart'
    const angle = cart ? target[0] : look
    if (mode !== 2 || target.length !== (cart ? 1 : 0) ||
        !/^-?\d+(\.\d+)?$/.test(angle) || Math.abs(+angle) > Math.PI + .0005) return
    if (cart) view.cart = true
    view.orbit = +angle
  }
  return view
}
