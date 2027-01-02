// South Mudd (#021) roof housing and the open frame above it, in world metres.
// Shell heights and equipment bounds fit 2023 survey returns. Member sizes, panel
// depths and the yaw of each part are estimates that fit those bounds.
const plaster = '#eee4d3',
  lip = '#ebdfcd',
  white = '#dedcd3',
  steel = '#a7a8a5',
  shroud = '#f5f5ef',
  face = '#3f4b5a'

const foot = 14.16, // Just below the 14.193 deck, which hides the wall ends.
  west = 17.96,
  east = 18.39,
  rimTop = 18.73
const [l, r, t, d] = [-214.46, -199.16, 164.62, 170.46]
const slope = [-205.84, -204.84],
  steps = 4
const rims = [
  [l, r, t, t + 0.3, rimTop, foot],
  [l, r, d - 0.3, d, rimTop, foot],
  [l, l + 0.3, t + 0.3, d - 0.3, rimTop, foot],
  [r - 0.3, r, t + 0.3, d - 0.3, rimTop, foot],
]
const annex = [-202.88, -199.19, d, 171.73, 16.7, foot]
// The lid climbs between the two levels. Each strip takes the height of its
// east edge so the solid never falls below the drawn slope.
const ramp = Array.from({ length: steps }, (_, i) => {
  const w = (slope[1] - slope[0]) / steps
  const top = west + ((east - west) * (i + 1)) / steps
  return [slope[0] + i * w, slope[0] + (i + 1) * w, t, d, top, foot]
})

const posts = [
  [-205.21, -204.98, 167.56, 167.79, 23.98, 17.89],
  [-204.4, -204.19, 169.72, 169.94, 24.02, 18.35],
  [-202.53, -202.34, 167.74, 167.93, 23.61, 18.35],
  [-202.55, -202.32, 169.36, 169.59, 23.4, 18.35],
]
const dish = [-206.39, -204.36, 166.43, 168.11, 24.95, 22.91]
const panels = [
  [-202.63, -201.23, 168.96, 170.18, 23.52, 22.24],
  [-202.47, -201.87, 167.54, 168.1, 23.61, 22.38],
]
const arm = [-204.37, -204.18, 169.76, 171.4, 23.44, 22.96],
  crosspiece = [-204.4, -203.15, 171.12, 171.81, 23.38, 23.26]
const frame = [
  [-205.15, -202.35, 167.63, 167.89, 22.82, 22.02],
  [-204.44, -202.35, 169.41, 169.82, 22.82, 22.02],
  [-204.43, -204.17, 167.83, 169.71, 22.84, 22.02],
]
// West, east, north, south, top and underside, shared by rays and flight.
export const muddVolumes = [
  [l, slope[0], t, d, west, foot],
  [slope[1], r, t, d, east, foot],
  ...ramp,
  ...rims,
  annex,
  ...posts,
  dish,
  ...panels,
  arm,
  crosspiece,
  ...frame,
]

const middle = ([x, X, z, Z]) => [(x + X) / 2, (z + Z) / 2]

function part(b, [x, X, z, Z], base, top, color) {
  b.box((x + X) / 2, (base + top) / 2, (z + Z) / 2, X - x, top - base, Z - z, color)
}

function level(b, [x, z], [X, Z], y, size) {
  const yaw = Math.atan2(z - Z, X - x)
  b.beam((x + X) / 2, y, (z + Z) / 2, Math.hypot(X - x, Z - z), size, size, steel, yaw)
}

// Two chords survive at any distance. The thin braces drop out far away.
function truss(b, [x, z], [X, Z], bays) {
  const [, , , , top, base] = frame[0]
  const low = base + 0.04,
    high = top - 0.04
  for (const y of [low, high]) level(b, [x, z], [X, Z], y, 0.08)
  const yaw = Math.atan2(z - Z, X - x),
    run = Math.hypot(X - x, Z - z) / bays,
    rise = high - low
  for (let i = 0; i < bays; i++) {
    const u = (i + 0.5) / bays,
      pitch = Math.atan2(i % 2 ? -rise : rise, run)
    b.box(
      x + (X - x) * u,
      (low + high) / 2,
      z + (Z - z) * u,
      Math.hypot(run, rise),
      0.05,
      0.05,
      steel,
      yaw,
      pitch,
    )
  }
}

function housing(b) {
  for (const rim of rims) {
    part(b, rim, foot, rimTop - 0.1, plaster)
    part(b, rim, rimTop - 0.1, rimTop, lip)
  }
  // Tuck the lids into the rim walls to close their seams.
  const n = t + 0.15,
    s = d - 0.15
  const lid = (x, X, y, Y) => b.quad([x, y, n], [x, y, s], [X, Y, s], [X, Y, n], white)
  lid(l + 0.15, slope[0], west, west)
  lid(slope[0], slope[1], west, east)
  lid(slope[1], r - 0.15, east, east)
  part(b, annex, foot, annex[4], plaster)
}

// The edge-on silhouette from Wilson (B77) and the 2023 returns fit
// a deep tapered shroud. Model the visible profile, not a guessed device.
function drum(b) {
  const n = 16
  const ring = (d, radius) =>
    Array.from({ length: n }, (_, i) => {
      const angle = (2 * Math.PI * i) / n,
        w = radius * Math.cos(angle)
      return [
        -205.4 + 0.53 * d + 0.848 * w,
        23.93 + radius * Math.sin(angle),
        167.3 + 0.848 * d - 0.53 * w,
      ]
    })
  const tail = ring(-0.49, 0.31),
    shoulder = ring(-0.29, 0.79),
    rim = ring(0.22, 1),
    edge = ring(0.31, 1.02),
    end = ring(0.57, 0.34)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    b.quad(tail[i], tail[j], shoulder[j], shoulder[i], '#516070')
    b.quad(shoulder[i], shoulder[j], rim[j], rim[i], '#77818b', .69)
    b.quad(rim[i], rim[j], edge[j], edge[i], shroud)
    b.quad(edge[i], edge[j], end[j], end[i], '#d3d3d0')
  }
  // Caps only on the two ends. The rings in between share their edges.
  for (let i = 1; i < n - 1; i += 2) {
    b.quad(tail[0], tail[Math.min(i + 2, n - 1)], tail[i + 1], tail[i], face)
    b.quad(end[0], end[i], end[i + 1], end[Math.min(i + 2, n - 1)], shroud)
  }
}

export function muddEquipment(b) {
  housing(b)
  for (const post of posts) {
    const [x, z] = middle(post),
      [, , , , top, base] = post
    b.beam(x, (top + base) / 2, z, 0.18, top - base, 0.18, steel)
  }
  truss(b, [-205.1, 167.68], [-202.4, 167.84], 3)
  truss(b, [-204.39, 169.77], [-202.4, 169.47], 2)
  truss(b, [-204.3, 167.73], [-204.3, 169.75], 2)
  drum(b)
  // Turned almost edge-on to the southwest view, where both look narrow.
  for (const [panel, post, width, depth] of [
    [panels[0], posts[3], 1.65, 0.2],
    [panels[1], posts[2], 0.68, 0.12],
  ]) {
    const [x, z] = middle(panel),
      [, , , , top, base] = panel,
      y = (top + base) / 2
    b.beam(x, y, z, width, top - base, depth, shroud, 0.7)
    level(b, middle(post), [x, z], y, 0.1)
  }
  level(b, [-204.275, 169.83], [-204.275, 171.34], arm[4] - 0.06, 0.12)
  level(b, [-204.33, 171.18], [-203.21, 171.75], crosspiece[4] - 0.06, 0.12)
}

// Keep the original deck clearance outside the housing. Pass the eye
// height when checking occupancy so one can still fly under the frame.
export function muddHeight(o, x, z, eye = Infinity) {
  let level = o.base + o.h + 2
  if (x < l || x > r || z < t || z > 171.81) return level
  for (const [left, right, front, rear, high, low] of muddVolumes) {
    if (x >= left && x <= right && z >= front && z <= rear && eye >= low && level < high)
      level = high
  }
  return level
}

export const muddPeak = Math.max(...muddVolumes.map((v) => v[4]))
// The line clipper uses bounding-box order, unlike flight panels.
export const muddSections = muddVolumes.map(([x, X, z, Z, hi, lo]) => [x, z, X, Z, hi, lo])

export function muddContact(x, z, bottom, top) {
  if (
    x < l - 0.12 ||
    x > r + 0.12 ||
    z < t - 0.12 ||
    z > 171.93 ||
    top < foot ||
    bottom > muddPeak + 0.45
  )
    return
  let cap
  // A restored link uses a two-metre margin, while flying checks the
  // lower metre only. Don't pull a clear view up through suspended metal.
  bottom = Math.max(bottom, top - 0.37 - 1)
  for (const [left, right, n, s, hi, lo] of muddVolumes) {
    if (
      x >= left - 0.12 &&
      x <= right + 0.12 &&
      z >= n - 0.12 &&
      z <= s + 0.12 &&
      bottom < hi + 0.45 &&
      top > lo &&
      !(cap >= hi)
    )
      cap = hi
  }
  return cap
}
