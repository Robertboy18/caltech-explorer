import { houseRoofHeight } from './tileRoofs'

// Flat, pale north ends of Page and Lloyd. The 2024 NAIP image and the dense
// LA B23 returns both put them at 4.32 m, a storey below the tiled hips.
// This is a campus height, not a height above each entrance datum.
export const lowDeck = 4.32

// Plan limits [west, north, east, south]. The south edges follow the step up
// to the tiled roof. The outer edges reach past the walls so a skewed
// footprint can't leave a sliver at the upper height. Lloyd keeps a low
// strip west of its long wing, as far as the return in the wall.
const lowEnds = {
  '053': [[181.34, 18.9, 194.22, 43.4]],
  '054': [[210.46, 26.25, 223.38, 43.5], [210.46, 43.5, 215.3, 46.07]],
}
// The walls under each step, drawn with the low deck on their right.
const steps = {
  '053': [[[193.77, 43.4], [183.07, 43.4]]],
  '054': [[[222.875, 43.5], [215.3, 43.5]], [[215.3, 43.5], [215.3, 45.49]]],
}
// One dark unit stands on each low deck. Its size and height are estimates.
const caps = { '053': [191.66, 30.78], '054': [218.1, 35.94] }
const capSize = [2.6, 1.4],
  capTop = 6.25
// The low roof projects past Lloyd's west return, over the walk. Nothing
// stands under it.
export const ledge = { rect: [210.35, 45.5, 215.01, 48.3], bottom: lowDeck - .18, top: lowDeck }

const pale = '#d3cfc0'
const within = ([l, t, r, d], x, z) => x >= l && x <= r && z >= t && z <= d

export const hasNorthEnd = (code) => code in lowEnds

export function capRect(code) {
  const [x, z] = caps[code] ?? []
  const [w, d] = capSize
  if (x !== undefined) return [x - w / 2, z - d / 2, x + w / 2, z + d / 2]
}

// World height of the low deck at a point, or undefined under the hips and on
// every other building. Callers still test the footprint themselves.
export function northEndHeight(b, x, z) {
  return lowEnds[b.code]?.some((rect) => within(rect, x, z)) ? lowDeck : undefined
}

// The highest drawn surface of Page or Lloyd at a point in its footprint.
export function northRoofHeight(b, x, z) {
  const cap = capRect(b.code)
  if (cap && within(cap, x, z)) return capTop
  const deck = northEndHeight(b, x, z) ?? b.base + b.h
  return Math.max(deck, houseRoofHeight(b, x, z) ?? deck)
}

// The ledge met by a camera spanning bottom to top, or undefined.
export function northLedge(x, z, bottom, top, pad = .22) {
  const [l, t, r, d] = ledge.rect
  if (x < l - pad || x > r + pad || z < t - pad || z > d + pad) return
  if (top >= ledge.bottom && bottom < ledge.top + .45) return ledge.top
}

// Whether a view passes through the ledge's thin slab.
export function crossesLedge(eye, dx, dy, dz, start, end) {
  const [l, t, r, d] = ledge.rect
  let from = start, to = end
  for (const [origin, rate, low, high] of [
    [eye.x, dx, l, r], [eye.y, dy, ledge.bottom, ledge.top], [eye.z, dz, t, d],
  ]) {
    if (!rate) {
      if (origin < low || origin > high) return false
      continue
    }
    const a = (low - origin) / rate, b = (high - origin) / rate
    from = Math.max(from, Math.min(a, b))
    to = Math.min(to, Math.max(a, b))
  }
  return from < to
}

// Keep the part of a convex ring where a*x + c*z + k is not negative.
function clip(ring, [a, c, k]) {
  const level = ([x, z]) => a * x + c * z + k
  const next = []
  let p = ring.at(-1)
  for (const q of ring) {
    const h = level(p),
      j = level(q)
    if (h * j < 0) {
      const f = h / (h - j)
      next.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f])
    }
    if (j >= 0) next.push(q)
    p = q
  }
  return next.length > 2 ? next : []
}

const sides = ([l, t, r, d]) => [[1, 0, -l], [-1, 0, r], [0, 1, -t], [0, -1, d]]

// Divide a convex roof face by one low rectangle. The pieces interpolate the
// same crossings, so the two decks share their corners.
function divide(ring, rect) {
  const high = []
  let low = ring
  for (const side of sides(rect)) {
    if (!low.length) break
    const rest = clip(low, side.map((v) => -v))
    if (rest.length) high.push(rest)
    low = clip(low, side)
  }
  return { low, high }
}

function sheet(b, ring, y, color) {
  for (let i = 2; i < ring.length; i++)
    for (const [x, z] of [ring[0], ring[i - 1], ring[i]]) b.vertex(x, y, z, color)
}

// One triangle of the roof deck, split between the two levels.
export function stepRoof(b, o, points, tile) {
  let high = [points]
  for (const rect of lowEnds[o.code]) {
    const rest = []
    for (const ring of high) {
      const parts = divide(ring, rect)
      if (parts.low.length) sheet(b, parts.low, lowDeck, pale)
      rest.push(...parts.high)
    }
    high = rest
  }
  for (const ring of high) sheet(b, ring, o.base + o.h, tile)
}

// The wall above a low deck, its eave and a strip of flashing at the foot.
// The eave stays on the high side so it can't reach over the low roof.
function riser(b, o, [x, z], [X, Z], wall, trim) {
  const length = Math.hypot(X - x, Z - z),
    top = o.base + o.h,
    angle = Math.atan2(z - Z, X - x),
    // Toward the low deck.
    nx = (z - Z) / length,
    nz = (X - x) / length,
    u = (x + X) / 2,
    v = (z + Z) / 2
  b.quad([x, lowDeck, z], [X, lowDeck, Z], [X, top, Z], [x, top, z], wall, .83)
  b.box(u - nx * .27, top - .1, v - nz * .27, length, .42, .54, trim, angle)
  b.box(u + nx * .05, lowDeck + .05, v + nz * .05, length, .16, .12, trim, angle)
}

// The step walls, the unit on the deck and Lloyd's ledge.
export function northFeatures(b, o, wall, trim) {
  for (const [from, to] of steps[o.code]) riser(b, o, from, to, wall, trim)
  const [l, t, r, d] = capRect(o.code)
  const x = (l + r) / 2, z = (t + d) / 2, foot = lowDeck - .01, lid = capTop - .1
  b.box(x, (foot + lid) / 2, z, r - l - .08, lid - foot, d - t - .08, '#8f8d84')
  b.box(x, capTop - .05, z, r - l, .1, d - t, '#a9a79d')
  if (o.code !== '054') return
  const { rect: [L, T, R, D], bottom, top } = ledge
  b.box((L + R) / 2, (bottom + top) / 2, (T + D) / 2, R - L, top - bottom, D - T, pale)
}

// Split one footprint edge into { start, end, low } runs, in metres along it.
// Sample just inside the wall, so an edge on the cut takes its own building's
// height. Rings run clockwise in x,z, as in structure().
export function wallSpans(o, [x, z], [X, Z], len) {
  const times = [0, 1]
  for (const rect of lowEnds[o.code] ?? [])
    for (const [a, c, k] of sides(rect)) {
      const h = a * x + c * z + k, j = a * X + c * Z + k
      if (h * j < 0) times.push(h / (h - j))
    }
  times.sort((a, b) => a - b)
  const spans = []
  for (let i = 1; i < times.length; i++) {
    if (times[i] - times[i - 1] < 1e-9) continue
    const t = (times[i - 1] + times[i]) / 2,
      u = x + (X - x) * t + ((Z - z) / len) * .01,
      v = z + (Z - z) * t - ((X - x) / len) * .01
    const low = northEndHeight(o, u, v) !== undefined
    const end = times[i] * len,
      last = spans.at(-1)
    if (last?.low === low) spans[spans.length - 1] = { ...last, end }
    else spans.push({ start: times[i - 1] * len, end, low })
  }
  return spans
}

// Whether something centred at u would break through the low roof.
export function overLow(spans, u, half) {
  return spans.some((s) => s.low && u + half > s.start && u - half < s.end)
}

const wallTop = (o, low) => (low ? lowDeck - o.base : o.h)

export function stepWalls(b, o, spans, skirt, plane, wall) {
  for (const { start, end, low } of spans) {
    const first = b.count,
      rise = wallTop(o, low)
    plane(start, -skirt, end - start, rise + skirt, 0, wall, .52)
    // Walls lighten toward the eaves. Continue the taller wall's gradient, or
    // the stucco changes tone where the two heights meet.
    const tone = .52 + (.48 * (rise + skirt)) / (o.h + skirt)
    if (low) b.shade(first, (_, y) => (y > o.base ? tone : 1))
  }
}

// Rims lap 7 cm past a real corner, and stop flush where the height changes.
export function stepEaves(o, spans, len, box, trim) {
  spans.forEach(({ start, end, low }, i) => {
    const from = i ? start : -.07,
      to = i < spans.length - 1 ? end : len + .07
    box((from + to) / 2, wallTop(o, low) - .1, to - from, .42, 0, .54, trim)
  })
}
