const range = { x: 495, z: 575, alt: 190, pitch: 1.46 }

// Campus metres to WGS84, the inverse of scripts/campus.py.
export const latLon = (x, z) => [34.1377 - z / 110935, x / 92240 - 118.1253]

/**
 * @typedef {{x:number,z:number,yaw:number,pitch:number,alt:number,mode:number,firstPerson?:boolean,orbit?:number}} OutdoorView
 * @typedef {{x:number,z:number,yaw:number,pitch:number,room:string,entry:string,seat?:{x:number,z:number}}} IndoorView
 *
 * A link that returns to one exact view of the simulator.
 * @param {string} base page address without a fragment
 * @param {OutdoorView|IndoorView} view
 * @returns {string}
 */
export function viewLink(base, view) {
  const { x, z, yaw, pitch } = view
  const turn = Math.atan2(Math.sin(yaw), Math.cos(yaw))
  if ('room' in view) {
    const { room, entry, seat } = view
    // Keep the standing point separate from the seat so standing up is safe.
    const pose = [x, z, turn, pitch]
    if (seat) pose.push(seat.x, seat.z)
    return `${base.split('#')[0]}#room=${room},${entry},${pose.map(v => v.toFixed(8)).join(',')}`
  }
  const { alt, mode } = view
  const pose = [x.toFixed(1), z.toFixed(1), turn.toFixed(2), pitch.toFixed(2), alt.toFixed(1), mode]
  const orbit = mode === 2 && view.orbit ? Math.atan2(Math.sin(view.orbit), Math.cos(view.orbit)) : 0
  if (mode !== 1 && (view.firstPerson || orbit)) pose.push(view.firstPerson ? 'first' : 'follow')
  if (orbit) pose.push(orbit.toFixed(3))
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
      (room === '051' && entry === 'patio') ||
      (room === '052' && entry === 'porch') ||
      (room === 'ramo' && entry === 'east')
    )) return
    if (![4, 6].includes(pose.length) || pose.some(v => !/^-?\d+(\.\d+)?$/.test(v) || Math.abs(+v) > 100)) return
    const [x, z, yaw, pitch, sx, sz] = pose.map(Number)
    if (Math.abs(yaw) > Math.PI + 1e-8 || Math.abs(pitch) > range.pitch) return
    return { room, entry, x, z, yaw, pitch, seat: sx === undefined ? undefined : { x: sx, z: sz } }
  }
  if (!hash.startsWith('#at=') || hash.length > 160) return
  const parts = hash.slice(4).split(',')
  if (parts.length > 8) return
  const [camera, look] = parts.splice(6)
  if (camera !== undefined && camera !== 'first' && !(camera === 'follow' && look)) return
  if (parts.length !== 6 || parts.some((v) => !/^-?\d+(\.\d+)?$/.test(v))) return
  const [x, z, yaw, pitch, alt, mode] = parts.map(Number)
  if (Math.abs(x) > range.x || Math.abs(z) > range.z || ![0, 1, 2].includes(mode)) return
  const up = mode === 1 ? Math.PI / 2 : range.pitch
  if (Math.abs(yaw) > Math.PI + 0.01 || pitch < -range.pitch || pitch > up || alt < 0 || alt > range.alt) return
  if (camera && mode === 1) return
  const view = { x, z, yaw, pitch, alt, mode }
  if (camera === 'first') view.firstPerson = true
  if (look !== undefined) {
    if (mode !== 2 || !/^-?\d+(\.\d+)?$/.test(look) || Math.abs(+look) > Math.PI + .0005) return
    view.orbit = +look
  }
  return view
}
