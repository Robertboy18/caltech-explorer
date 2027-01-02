import { wingPoint, galleryWidth, levelHeight } from './catalinaPlan'
import {
  stairLane,
  stairRun,
  stairDepth,
  stairStart,
  stairTop,
  treadCount,
  tread,
  catSteps,
} from './catalinaAccess'

const fence = ['#ad9989', '#a99789', '#9e8e7f', '#a59684']
const timber = ['#665145', '#725c4c', '#6e5446', '#786052']
const frame = '#493730',
  edge = '#574034',
  soffit = '#bf8959'
const half = galleryWidth / 2
const railInset = 0.037

function point(d, u, y, v) {
  const [x, z] = wingPoint(d, u, v)
  return [x, y, z]
}
function hit(b, d, u, v, width, depth, lo, hi, meta) {
  b.contacts?.box(...wingPoint(d, u, v), width, depth, d.angle, lo, hi, meta)
}

// Slats are double-sided strips. Only the stringers and handrails need
// solid profiles. The two endpoints may be at different elevations.
function guard(b, d, a, v, y, c, w, h, boards = fence) {
  const delta = c - a,
    dv = w - v
  const run = Math.hypot(delta, dv)
  if (run < 0.022) return
  const [x, z] = wingPoint(d, (a + c) / 2, (v + w) / 2)
  const yaw = d.angle - Math.atan2(dv, delta),
    pitch = Math.atan2(h - y, run)
  const len = Math.hypot(run, h - y)
  // The Housing photo shows pale boards fastened over two broad rails,
  // with their tips hanging below the gallery lip. Keep the existing
  // contact width and leave the darker stair guards and end returns alone.
  const gallery = boards === fence && dv === 0
  const top = boards === fence ? '#887a6a' : edge
  const rise = gallery ? 0.184 : 0.078
  for (const t of gallery ? [-0.012, 0.94] : [0.127, 0.993])
    b.box(x, (y + h) / 2 + t, z, len + 0.018, rise, 0.079, top, yaw, pitch)
  b.contacts?.box(x, z, run, 0.09, yaw, Math.min(y, h) - 0.116, Math.max(y, h) + 1.058)
  const count = Math.max(1, Math.round(run / 0.148))
  const face = gallery ? Math.sign(v) * (half + 0.006) : v
  function at(k, offset) {
    return point(d, a + delta * k, y + (h - y) * k + offset, face + dv * k)
  }
  for (let i = 0; i < count; i++) {
    const p = (i + 0.153) / count,
      q = (i + 0.847) / count
    b.quad(at(p, -0.198), at(q, -0.198), at(q, 0.973), at(p, 0.973), boards[i % 4], 0.77)
  }
}

function edgeRails(b, d, y, side) {
  const v = side * (half - railInset)
  const draw = (a, c) => {
    if (c - a > 0.056) guard(b, d, a, v, y + a * d.grade, c, v, y + c * d.grade)
  }
  let last = side === -1 && d.skew ? d.skew : 0
  for (const { u, width } of d.openings.filter((g) => g.side === side).sort((a, b) => a.u - b.u)) {
    draw(last, u - width / 2)
    last = u + width / 2
  }
  draw(last, d.length)
}

function walkway(b, d, link) {
  const { length: L, grade } = d
  if (link && d.host.cat === 119) {
    for (const u of [L * 0.352, L * 0.704])
      for (const side of [-1, 1]) {
        const v = side * (half - 0.074),
          lo = d.base + grade * u
        b.box(...point(d, u, lo + 2.786, v), 0.158, 7.413, 0.158, edge, d.angle)
        b.box(...point(d, u, lo + 0.151, v), 0.248, 0.455, 0.248, '#91806a', d.angle)
        hit(b, d, u, v, 0.221, 0.221, lo - 0.34, lo + 6.487)
      }
  }
  for (const level of [1, 2]) {
    const y = d.base + level * levelHeight,
      h = y + L * grade
    if (link) {
      const at = (height) => point(d, L / 2, (y + h) / 2 + height, 0)
      const pitch = Math.atan(grade),
        length = L * Math.hypot(1, grade)
      if (d.skew) {
        const ring = (h) => [
          point(d, d.skew, h, -half),
          point(d, L, h, -half),
          point(d, L, h, half),
          point(d, 0, h, half),
        ]
        const a = ring(y),
          c = ring(y - 0.26)
        b.quad(...a, edge)
        b.quad(...c, soffit)
        for (let i = 0; i < 3; i++) b.quad(a[i], a[i + 1], c[i + 1], c[i], edge)
      } else {
        b.box(...at(-0.12), length + 0.039, 0.254, galleryWidth, edge, d.angle, pitch)
        b.box(...at(-0.252), length, 0.026, galleryWidth - 0.104, soffit, d.angle, pitch)
      }
      // Short sections leave the full measured headroom under a sloped span.
      const pieces = d.skew ? 10 : 1 + Math.floor(Math.abs(h - y) / 0.128)
      for (let i = 0; i < pieces; i++) {
        const u = ((i + 0.5) * L) / pieces
        const t = y + grade * u
        const margin = (Math.abs(grade) * L) / (2 * pieces)
        const trim = d.skew ? galleryWidth * Math.max(0, 1 - u / d.skew) : 0
        hit(
          b,
          d,
          u,
          trim / 2,
          L / pieces,
          galleryWidth - trim,
          t - 0.27 - margin,
          t + 0.01 + margin,
          catSteps,
        )
      }
      edgeRails(b, d, y, -1)
    }
    edgeRails(b, d, y, 1)
    if (!d.left) guard(b, d, 0.045, -half, y, 0.045, half, y)
    if (!d.right) guard(b, d, L - 0.045, -half, h, L - 0.045, half, h)
  }
}

function stair(b, t) {
  const lane = stairLane,
    run = stairRun,
    end = stairDepth
  const box = (x, y, z, w, h, d, c, rx = 0) =>
    b.box(...point(t, x, y, z), w, h, d, c, t.angle, 0, rx)
  const bottom = Math.min(t.base, t.foot) - 1.5,
    top = t.base + levelHeight * 2 + 1.061
  for (const s of [-1, 1]) {
    const x = s * (lane - 0.046)
    for (const z of [0.012, run, end - 0.058]) {
      const h = z > run ? top - levelHeight / 2 : top
      box(x, (bottom + h) / 2, z, 0.157, h - bottom, 0.159, frame)
      hit(b, t, x, z, 0.157, 0.159, bottom, h)
    }
  }
  // The central newel separates the two runs. Keep the turn across
  // the intermediate platform open above and below the same point.
  box(0, (bottom + top) / 2, 0.012, 0.146, top - bottom, 0.164, edge)
  hit(b, t, 0, 0.012, 0.146, 0.164, bottom, top)
  const spine = t.base + levelHeight * 2 - 0.18
  box(0, (bottom + spine) / 2, run / 2, 0.152, spine - bottom, run, '#965539')
  hit(b, t, 0, run / 2, 0.152, run, bottom, spine)
  for (let level = 1; level <= 2; level++) {
    const h = t.base + level * levelHeight
    box(0, h - 0.293, -0.279, 0.41, 0.075, 0.271, edge)
    box(0, h - 0.337, -0.279, 0.335, 0.025, 0.195, '#fff3cf')
  }
  for (let level = 0; level < 2; level++) {
    const y = t.base + (level + 0.5) * levelHeight
    const v = (run + end) / 2
    box(0, y - 0.093, v, lane * 2, 0.186, end - run, edge)
    box(0, y - 0.199, v, lane * 2 - 0.129, 0.028, end - run - 0.042, soffit)
    hit(b, t, 0, v, lane * 2, end - run, y - 0.213, y, catSteps)
    guard(b, t, -lane, end - 0.047, y, lane, end - 0.047, y, timber)
    for (const s of [-1, 1]) {
      const x = (s * lane) / 2,
        r = s * (lane - 0.05)
      guard(b, t, r, run, y, r, end - 0.075, y, timber)
      const start = stairStart(t, level, s)
      const pitch = Math.atan2(start - y, run)
      const length = Math.hypot(y - start, run)
      for (const u of [s * 0.047, r]) {
        box(u, (start + y) / 2 - 0.048, run / 2, 0.088, 0.243, length + 0.081, edge, pitch)
        box(u, (start + y) / 2 + 0.946, run / 2, 0.079, 0.069, length + 0.032, frame, pitch)
      }
      // Vertical balusters between the sloping stringer and rail.
      for (let i = 0; i < 15; i++) {
        const a = (i + 0.313) / 15,
          c = (i + 0.687) / 15
        const at = (q, h) => point(t, r, start + (y - start) * q + h, run * q)
        b.quad(at(a, -0.065), at(c, -0.065), at(c, 0.94), at(a, 0.94), timber[i % 4])
      }
      for (let i = 0; i < treadCount; i++) {
        const z = (i + 0.5) * tread
        const h = stairTop(t, level, s, i)
        box(x, h - 0.047, z, lane - 0.111, 0.094, tread + 0.019, '#4d4037')
        box(x, h - 0.011, z + s * 0.139, lane - 0.113, 0.024, 0.034, '#837468')
        hit(b, t, x, z, lane, tread + 0.002, h - 0.193, h, catSteps)
        hit(b, t, r, z, 0.093, tread, h - 0.18, h + 1)
        hit(b, t, s * 0.047, z, 0.088, tread, h - 0.182, h + 1)
      }
    }
    // A flight begins here on level 1. At the highest storey the same
    // edge has a guard. Leave the descending half open on both floors.
    if (level === 1) guard(b, t, -lane, 0.034, top - 1.061, 0, 0.034, top - 1.061, timber)
  }
}

export function drawAccess(plan, batchFor) {
  for (const d of plan.galleries) walkway(batchFor(d.host), d, false)
  for (const d of plan.links) walkway(batchFor(d.host), d, true)
  for (const t of plan.towers) stair(batchFor(t.host), t)
}
