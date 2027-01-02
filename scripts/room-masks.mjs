import { atRoomExit } from '../src/interiors/roomBoundary.js'

// Flood the corner lattice from the actual door. An enclosed utility
// closet may have an empty floor but no path to the visitor space.
function interiorCorners(corners, room, blocked) {
  const { x, z } = room.spawn ?? { x: 0, z: room.start }
  const seen = new Uint8Array(corners.length)
  const queue = []
  function enter(i, j, previous) {
    if (i < 0 || j < 0 || i > 256 || j > 256) return
    const p = j * 257 + i
    if (seen[p] || corners[p]) return
    const next = { x: i / 4 - 32, z: j / 4 - 32 }
    if (atRoomExit(room, next) ||
        blocked((next.x + previous.x) / 2, (next.z + previous.z) / 2)) return
    seen[p] = 1
    queue.push(p)
  }
  const col = Math.floor((x + 32) * 4), row = Math.floor((z + 32) * 4)
  for (const i of [col, col + 1])
    for (const j of [row, row + 1]) enter(i, j, { x, z })
  if (!queue.length) throw Error('No clear entrance to ' + room.title + ' at ' + x + ',' + z)
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k] % 257, j = Math.floor(queue[k] / 257)
    const point = { x: i / 4 - 32, z: j / 4 - 32 }
    enter(i - 1, j, point)
    enter(i + 1, j, point)
    enter(i, j - 1, point)
    enter(i, j + 1, point)
  }
  return seen
}

// A tile can clip the tip of a rotated chair without covering any
// corner or midpoint. packPose and substitute landings round to cm.
// Check every representable point once at bake time, using the same
// division as the wire format (including negative coordinates).
function clearLanding(x, z, blocked, room) {
  for (let i = 0; i < 25; i++) {
    const u = (x * 100 + i) / 100
    for (let j = 0; j < 25; j++) {
      const v = (z * 100 + j) / 100
      if (blocked(u, v) || (room && atRoomExit(room, { x: u, z: v }))) return false
    }
  }
  return true
}

// A visitor can skim a table in a partially blocked 25 cm cell. The room
// server should only choose an arrival in a cell sampled as completely open.
// Each answer costs a single bit per cell at runtime.
export function roomMasks(blocked, room) {
  const cells = new Uint8Array(256 * 256 / 8)
  const landings = new Uint8Array(cells.length)
  const corners = new Uint8Array(257 * 257)
  let west = 256, north = 256, east = 0, south = 0
  for (let j = 0; j <= 256; j++) {
    for (let i = 0; i <= 256; i++) {
      if (blocked(i / 4 - 32, j / 4 - 32)) corners[j * 257 + i] = 1
      else {
        west = Math.min(west, i)
        north = Math.min(north, j)
        east = Math.max(east, i)
        south = Math.max(south, j)
      }
    }
  }
  const connected = room && interiorCorners(corners, room, blocked)
  // A rotated chair and a wall can cover opposite corners without
  // touching. Refine the room boundary to 7.8 mm, the rest to 31 mm.
  function gap(x, z, n) {
    for (let a = 0; a <= n; a++)
      for (let b = 0; b <= n; b++)
        if (!blocked(x + a / (4 * n), z + b / (4 * n))) return true
    return false
  }
  for (let j = 0; j < 256; j++) {
    for (let i = 0; i < 256; i++) {
      const p = j * 257 + i
      const count = corners[p] + corners[p + 1] + corners[p + 257] + corners[p + 258]
      if (count !== 0 && count !== 4) continue
      const bit = j * 256 + i
      const x = i / 4 - 32, z = j / 4 - 32
      if (count === 0) {
        if (connected && !(connected[p] && connected[p + 1] && connected[p + 257] && connected[p + 258])) continue
        if (room && atRoomExit(room, { x: x + .125, z: z + .125 })) continue
        if (!blocked(x + .125, z + .125) && !blocked(x + .125, z) &&
            !blocked(x + .125, z + .25) && !blocked(x, z + .125) && !blocked(x + .25, z + .125) &&
            clearLanding(x, z, blocked, room))
          landings[bit >> 3] |= 1 << (bit & 7)
      } else {
        if (!blocked(x + .125, z + .125)) continue
        const inset = Math.min(i - west, east - i, j - north, south - j)
        if (inset >= -1 && gap(x, z, inset < 1 ? 32 : 8)) continue
        cells[bit >> 3] |= 1 << (bit & 7)
      }
    }
  }
  return { cells, landings }
}
