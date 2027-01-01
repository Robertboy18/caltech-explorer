// The campus ground as it is painted, which is not always as it is mapped:
// several courts are paved over mapped planting beds. The game's own painting
// functions draw onto a stand-in canvas that remembers only green or not.
import { entrySurfaces, libraryPaving, surfaces } from '../src/world/grounds/surfaces.js'

const step = 0.25
// The play areas, with room to spare.
const box = { x0: -245, z0: -360, x1: 320, z1: 310 }

function green(style) {
  const text = String(style)
  // Washes and outlines leave what is under them.
  if (text.length === 9 && parseInt(text.slice(7), 16) < 160) return
  if (!/^#[0-9a-f]{6}/i.test(text)) return
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(text.slice(i, i + 2), 16))
  return g >= r && g > b * 1.05
}

function canvas() {
  const w = Math.ceil((box.x1 - box.x0) / step),
    h = Math.ceil((box.z1 - box.z0) / step)
  const soft = new Uint8Array(w * h)
  let matrix = [1, 0, 0, 1, 0, 0],
    clips = [],
    path = []
  const saved = []
  const at = (x, y) => [matrix[0] * x + matrix[2] * y + matrix[4], matrix[1] * x + matrix[3] * y + matrix[5]]
  const turn = (a, b, c, d, e, f) => {
    const [m0, m1, m2, m3, m4, m5] = matrix
    matrix = [m0 * a + m2 * b, m1 * a + m3 * b, m0 * c + m2 * d, m1 * c + m3 * d, m0 * e + m2 * f + m4, m1 * e + m3 * f + m5]
  }
  const insideRings = (rings, x, z, even) => {
    let winding = 0,
      crossings = 0
    for (const ring of rings)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [a, b] = ring[j],
          [c, d] = ring[i]
        if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) {
          crossings++
          winding += d > b ? 1 : -1
        }
      }
    return even ? crossings % 2 === 1 : winding !== 0
  }
  const set = (i, j, value) => {
    const x = box.x0 + (i + 0.5) * step,
      z = box.z0 + (j + 0.5) * step
    if (clips.every((rings) => insideRings(rings, x, z, false))) soft[j * w + i] = value
  }
  // Scanline fill of the current path.
  function fillRings(rings, value, even) {
    let top = Infinity,
      bottom = -Infinity
    for (const ring of rings)
      for (const [, z] of ring) {
        top = Math.min(top, z)
        bottom = Math.max(bottom, z)
      }
    const first = Math.max(0, Math.floor((top - box.z0) / step)),
      last = Math.min(h - 1, Math.ceil((bottom - box.z0) / step))
    for (let j = first; j <= last; j++) {
      const z = box.z0 + (j + 0.5) * step,
        cuts = []
      for (const ring of rings)
        for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
          const [a, b] = ring[k],
            [c, d] = ring[i]
          if (b > z !== d > z) cuts.push([((c - a) * (z - b)) / (d - b) + a, d > b ? 1 : -1])
        }
      cuts.sort((p, q) => p[0] - q[0])
      let winding = 0
      for (let n = 0; n + 1 < cuts.length; n++) {
        winding += cuts[n][1]
        if (even ? n % 2 : !winding) continue
        const from = Math.max(0, Math.ceil((cuts[n][0] - box.x0) / step - 0.5)),
          to = Math.min(w - 1, Math.floor((cuts[n + 1][0] - box.x0) / step - 0.5))
        for (let i = from; i <= to; i++) clips.length ? set(i, j, value) : (soft[j * w + i] = value)
      }
    }
  }
  function strokeRings(rings, value, width) {
    const half = width / 2
    for (const ring of rings)
      for (let n = 1; n < ring.length; n++) {
        const [a, b] = ring[n - 1],
          [c, d] = ring[n],
          u = c - a,
          v = d - b,
          len = u * u + v * v || 1
        const i0 = Math.max(0, Math.floor((Math.min(a, c) - half - box.x0) / step)),
          i1 = Math.min(w - 1, Math.ceil((Math.max(a, c) + half - box.x0) / step)),
          j0 = Math.max(0, Math.floor((Math.min(b, d) - half - box.z0) / step)),
          j1 = Math.min(h - 1, Math.ceil((Math.max(b, d) + half - box.z0) / step))
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const x = box.x0 + (i + 0.5) * step,
              z = box.z0 + (j + 0.5) * step,
              t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / len))
            if (Math.hypot(x - a - t * u, z - b - t * v) <= half) set(i, j, value)
          }
      }
  }
  const curve = (points) => {
    const ring = path.at(-1) ?? path[path.push([]) - 1]
    for (const p of points) ring.push(at(...p))
  }
  const arc = (cx, cy, rx, ry, from, to, back) => {
    let span = to - from
    if (back && span > 0) span -= Math.PI * 2
    if (!back && span < 0) span += Math.PI * 2
    curve(Array.from({ length: 33 }, (_, i) => [cx + rx * Math.cos(from + (span * i) / 32), cy + ry * Math.sin(from + (span * i) / 32)]))
  }
  const rect = (x, y, rw, rh) => [[x, y], [x + rw, y], [x + rw, y + rh], [x, y + rh]].map((p) => at(...p))
  const bend = (p) => (t) => {
    let q = p
    while (q.length > 1) q = q.slice(1).map((b, i) => [q[i][0] + (b[0] - q[i][0]) * t, q[i][1] + (b[1] - q[i][1]) * t])
    return q[0]
  }
  let cursor = [0, 0]
  const known = {
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    save: () => saved.push([matrix, clips, known.fillStyle, known.strokeStyle, known.lineWidth]),
    restore: () => {
      const state = saved.pop()
      if (state) [matrix, clips, known.fillStyle, known.strokeStyle, known.lineWidth] = state
    },
    translate: (x, y) => turn(1, 0, 0, 1, x, y),
    scale: (x, y) => turn(x, 0, 0, y, 0, 0),
    rotate: (a) => turn(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0),
    beginPath: () => (path = []),
    closePath: () => path.at(-1)?.length && path.at(-1).push(path.at(-1)[0]),
    moveTo: (x, y) => ((cursor = [x, y]), path.push([at(x, y)])),
    lineTo: (x, y) => ((cursor = [x, y]), curve([[x, y]])),
    quadraticCurveTo: (a, b, x, y) => {
      const f = bend([cursor, [a, b], [x, y]])
      curve(Array.from({ length: 16 }, (_, i) => f((i + 1) / 16)))
      cursor = [x, y]
    },
    bezierCurveTo: (a, b, c, d, x, y) => {
      const f = bend([cursor, [a, b], [c, d], [x, y]])
      curve(Array.from({ length: 24 }, (_, i) => f((i + 1) / 24)))
      cursor = [x, y]
    },
    arc: (x, y, r, a, b, back) => arc(x, y, r, r, a, b, back),
    ellipse: (x, y, rx, ry, spin, a, b, back) => arc(x, y, rx, ry, a + spin, b + spin, back),
    rect: (...r) => path.push(rect(...r)),
    roundRect: (x, y, rw, rh) => path.push(rect(x, y, rw, rh)),
    fill: (rule) => {
      const value = green(known.fillStyle)
      if (value !== undefined) fillRings(path, +value, rule === 'evenodd')
    },
    fillRect: (...r) => {
      const value = green(known.fillStyle)
      if (value !== undefined) fillRings([rect(...r)], +value, false)
    },
    stroke: () => {
      const value = green(known.strokeStyle)
      if (value !== undefined) strokeRings(path, +value, known.lineWidth * Math.hypot(matrix[0], matrix[1]))
    },
    clip: () => (clips = [...clips, path.map((ring) => [...ring])]),
  }
  const context = new Proxy(known, {
    get: (target, key) => (key in target ? target[key] : () => ({ addColorStop() {} })),
    set: (target, key, value) => ((target[key] = value), true),
  })
  return {
    context,
    soft: (x, z) => {
      const i = Math.floor((x - box.x0) / step),
        j = Math.floor((z - box.z0) / step)
      return i >= 0 && j >= 0 && i < w && j < h && soft[j * w + i] === 1
    },
  }
}

/**
 * @param {object} data  campus data prepared as src/main.js prepares it
 * @returns {(x: number, z: number) => boolean} whether the ground there is green
 */
export function paintedGreen(data) {
  const { context, soft } = canvas()
  // The same order as the terrain texture in src/engine/build.js.
  for (const [ring, kind] of data.areas) {
    context.fillStyle = kind === 'water' ? '#42acbf' : kind === 'grass' ? '#91bb60' : '#929490'
    context.beginPath()
    ring.forEach(([x, z]) => context.lineTo(x, z))
    context.fill()
  }
  surfaces(context, data)
  libraryPaving(context)
  entrySurfaces(context, false, data)
  return soft
}
