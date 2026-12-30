// Whether a seeker could see any part of a hider, from a coarse survey of the
// solid walls in each play area (scripts/bake-hide-sight.mjs). Rays go from the
// seeker's eye to several points on the hider's body. One clear ray sends the
// hider, and the browser's own depth test still covers whatever is covered, so
// every doubt is settled toward "seen".
import { eyeHeight, sightRange } from './hide.js'

// Survey cells across and up, in metres.
export const cell = 0.5
export const band = 0.15
// Nothing within arm's reach of the eye blocks: a cell is too coarse there, and
// a trunk beside the seeker would look twice its width. Buildings keep a walker
// further off than this. At the body's end only the last few centimetres are
// left out, as people crouch right up against thin screens.
const nearEye = 0.8,
  nearBody = 0.05
// Somebody this close is as good as found.
const touching = 1.2
// Half a metre of cell, close to the eye, can swallow a whole body that really
// shows past an edge. So the eye looks from this far either side as well.
const margin = 0.3

// [right, up, forward] in the hider's own frame: head, hips, tail, both sides.
// The crouched beaver is 1.40 high, 0.86 wide and reaches 0.96 behind its feet.
export const bodyPoints = Object.freeze({
  crouch: [[0, 1.34, 0.28], [0, 0.65, -0.1], [0, 0.3, -0.9], [-0.4, 0.8, 0], [0.4, 0.8, 0]],
  stand: [[0, 1.8, 0.2], [0, 0.9, -0.1], [0, 0.45, -0.9], [-0.4, 1.25, 0], [0.4, 1.25, 0]],
})

/** World positions of those points for feet at `pose`. Yaw 0 looks toward -z. */
export function bodyAt({ x, y, z, yaw = 0, crouch }) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return bodyPoints[crouch ? 'crouch' : 'stand'].map(([right, up, forward]) => [
    x + right * c + forward * s,
    y + up,
    z + right * s - forward * c,
  ])
}

const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

/** One area of rooms/hideSight.json, unpacked for tracing. */
export function readArea({ x0, z0, n, y0, palette, cells, boxes = [] }) {
  const words = new Uint32Array(bytes(palette).buffer),
    index = new Uint16Array(n * n),
    input = bytes(cells)
  let pos = 0,
    at = 0
  const number = () => {
    let value = 0,
      scale = 1,
      byte
    do {
      byte = input[pos++]
      value += (byte & 127) * scale
      scale *= 128
    } while (byte > 127)
    return value
  }
  while (pos < input.length) {
    const run = number(),
      entry = number()
    index.fill(entry, at, at + run)
    at += run
  }
  if (at !== n * n) throw Error('Incomplete sight survey')
  return { x0, z0, n, y0, words, index, boxes }
}

const has = (lo, hi, k) => (k >= 0 && k < 32 ? (lo >>> k) & 1 : k >= 32 && k < 64 ? (hi >>> (k - 32)) & 1 : 0)

/**
 * Whether the straight line between two points [x, y, z] is unbroken. A cell
 * holds a wall running north-south (crossing its middle in x), one running
 * east-west (in z), or both, crossed like a plus. With `whole`, such a cell
 * blocks all over: closer to how well a place hides, but the end of a slanted
 * wall can then seem to hide somebody who is in plain view.
 */
export function clearRay({ x0, z0, n, y0, words, index }, from, to, whole = false) {
  const ax = (from[0] - x0) / cell,
    az = (from[2] - z0) / cell,
    dx = (to[0] - x0) / cell - ax,
    dz = (to[2] - z0) / cell - az,
    dy = to[1] - from[1],
    length = Math.hypot(dx * cell, dy, dz * cell)
  const start = nearEye / length,
    end = 1 - nearBody / length
  if (!(end > start)) return true
  const level = (t) => Math.floor((from[1] + dy * t - y0) / band)
  let i = Math.floor(ax),
    j = Math.floor(az),
    t = 0
  const si = Math.sign(dx),
    sj = Math.sign(dz),
    stepX = dx ? Math.abs(1 / dx) : Infinity,
    stepZ = dz ? Math.abs(1 / dz) : Infinity
  let nextX = dx ? (i + (si > 0 ? 1 : 0) - ax) / dx : Infinity,
    nextZ = dz ? (j + (sj > 0 ? 1 : 0) - az) / dz : Infinity
  // Height band k of the wall in a cell: `half` 0 asks for x walls, 2 for z.
  const wall = (i, j, k, half) => {
    if (i < 0 || j < 0 || i >= n || j >= n) return 0
    const at = index[j * n + i] * 4 + half
    return has(words[at], words[at + 1], k)
  }
  // A wall a little off square is held as a flight of steps. Join them, or a
  // shallow ray slips between one tread and the next.
  const chink = (a, b, c, d) => (a && d && !b && !c) || (b && c && !a && !d)
  while (t < end) {
    const leave = Math.min(nextX, nextZ, 1)
    const lo = Math.max(t, start),
      hi = Math.min(leave, end)
    if (hi >= lo && i >= 0 && j >= 0 && i < n && j < n) {
      const entry = index[j * n + i] * 4
      if (entry) {
        const xl = words[entry],
          xh = words[entry + 1],
          zl = words[entry + 2],
          zh = words[entry + 3]
        if (whole && (xl & zl || xh & zh)) {
          const a = level(lo),
            b = level(hi)
          for (let k = Math.min(a, b); k <= Math.max(a, b); k++) if (has(xl & zl, xh & zh, k)) return false
        }
        if (dx && (xl || xh)) {
          const at = (i + 0.5 - ax) / dx
          if (at >= lo && at <= hi && has(xl, xh, level(at))) return false
        }
        if (dz && (zl || zh)) {
          const at = (j + 0.5 - az) / dz
          if (at >= lo && at <= hi && has(zl, zh, level(at))) return false
        }
      }
    }
    if (leave >= 1) break
    t = leave
    const across = t >= start && t <= end
    if (nextX <= nextZ) {
      if (across) {
        const r = Math.floor(az + dz * t - 0.5),
          k = level(t)
        if (chink(wall(i, r, k, 2), wall(i, r + 1, k, 2), wall(i + si, r, k, 2), wall(i + si, r + 1, k, 2))) return false
      }
      i += si
      nextX += stepX
    } else {
      if (across) {
        const q = Math.floor(ax + dx * t - 0.5),
          k = level(t)
        if (chink(wall(q, j, k, 0), wall(q + 1, j, k, 0), wall(q, j + sj, k, 0), wall(q + 1, j + sj, k, 0))) return false
      }
      j += sj
      nextZ += stepZ
    }
  }
  return true
}

// Whether the line passes through the solid part of a piece of cover: an
// upright box [x, z, cos, sin, half along, half across, low, high].
function through([x, z, c, s, along, across, low, high], a, b) {
  let enter = 0,
    leave = 1
  const slab = (from, to, least, most) => {
    const d = to - from
    if (!d) return from >= least && from <= most
    const t = (least - from) / d,
      u = (most - from) / d
    enter = Math.max(enter, Math.min(t, u))
    leave = Math.min(leave, Math.max(t, u))
    return enter <= leave
  }
  const ax = a[0] - x,
    az = a[2] - z,
    bx = b[0] - x,
    bz = b[2] - z
  return (
    slab(a[1], b[1], low, high) &&
    slab(ax * c - az * s, bx * c - bz * s, -along, along) &&
    slab(ax * s + az * c, bx * s + bz * c, -across, across)
  )
}

/**
 * @param {object} data  parsed rooms/hideSight.json
 * @param {{ strict?: boolean }} [options]  `strict` judges how well a place
 *   itself hides: one eye, no benefit of the doubt. The game leaves it off.
 * @returns {(areaId: string, from: {x: number, y: number, z: number, crouch?: boolean},
 *   to: {x: number, y: number, z: number, yaw: number, crouch?: boolean}) => boolean}
 *   `from` and `to` are feet positions, as room poses are.
 */
export function sightOf(data, { strict = false } = {}) {
  const read = new Map()
  const survey = (id) => {
    if (!read.has(id)) read.set(id, data?.areas?.[id] ? readArea(data.areas[id]) : null)
    return read.get(id)
  }
  const sides = strict ? [0] : [0, -margin, margin]
  return (areaId, from, to) => {
    const dx = to.x - from.x,
      dz = to.z - from.z,
      d = Math.hypot(dx, dz)
    if (!(d <= sightRange)) return false
    const grid = survey(areaId)
    if (!grid || !d) return true
    const height = from.y + eyeHeight[from.crouch ? 'crouch' : 'stand'],
      body = bodyAt(to)
    // Sideways is square to the line toward the target.
    return sides.some((side) => {
      const eye = [from.x - (dz / d) * side, height, from.z + (dx / d) * side]
      // Cover pieces are known exactly, so they block however near the eye is.
      return body.some(
        (point) =>
          (d < touching || clearRay(grid, eye, point, strict)) &&
          !grid.boxes.some((box) => through(box, eye, point)),
      )
    })
  }
}
