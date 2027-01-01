import { facade } from '../kit/campus'
import { tower, canopy } from '../wilson/utilityPlan'

const [west, north, east, south] = tower
const [left, front, right, back, , soffit] = canopy
const span = east - west,
  length = south - north
const silver = '#bcc7ce',
  trim = '#d9dfe2',
  steel = '#848e94'
const center = -220.56,
  deck = 5.96

// The contractor's west elevation shows one full-height grey bay at the
// north end. The clay band wraps around the southwest corner, not the field.
function panels(b, x, z, yaw, width, count, clay) {
  const { box, pt } = facade(b, x, 0, z, yaw)
  const pitch = width / count,
    base = -2.82
  box(0, (base - 5) / 2, -0.08, width, base + 5, 0.19, '#9c9992')
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) * pitch - width / 2
    const a = u - pitch / 2 + (i ? 0.017 : 0),
      c = u + pitch / 2 - (i + 1 < count ? 0.017 : 0)
    // Shade the lower fold on the panel itself. A separate sliver here
    // breaks into black dashes as the seam falls below a pixel in flight.
    function band(low, high, n, red) {
      const h = (high - low) / n,
        face = red ? '#ce7858' : '#a5b1bc'
      if (i)
        b.quad(
          pt(a - 0.034, low, 0),
          pt(a, low, 0),
          pt(a, high, 0),
          pt(a - 0.034, high, 0),
          red ? '#9a5940' : '#84919b',
        )
      for (let k = 0; k < n; k++) {
        const y = low + k * h
        b.quad(
          pt(a, y, 0),
          pt(c, y, 0),
          pt(c, y + 0.12, 0),
          pt(a, y + 0.12, 0),
          face,
          red ? 0.88 : 0.84,
        )
        b.quad(pt(a, y + 0.12, 0), pt(c, y + 0.12, 0), pt(c, y + h, 0), pt(a, y + h, 0), face)
      }
    }
    // Back-projecting the colour break onto x = -229.62 gives 3.5 m.
    if (clay(i)) band(base, 3.52, 13, true)
    else band(base, 3.52, 6, false)
    band(3.52, soffit, 3, false)
  }
}

// Four folded roof strips with a clear opening, a deep shadow line below
// the fascia and standing seams on top. Dimensions of the folds estimated.
function crown(b) {
  const mx = (left + right) / 2,
    mz = (front + back) / 2
  const lip = 7.54,
    returns = 2.59
  function strip(x, z, yaw, w, d, n) {
    const { box } = facade(b, x, 0, z, yaw)
    box(0, 7.035, -d / 2, w, 0.91, d - 0.08, silver)
    box(0, lip - 0.056, -d / 2, w, 0.112, d, trim)
    box(0, soffit + 0.037, -d / 2, w, 0.074, d, '#87969f')
    for (let i = 0; i < n; i++)
      box(((i + 0.5) / n - 0.5) * w, 7.57, -d / 2, 0.061, 0.05, d - 0.04, '#bcc6cb')
    const bays = Math.ceil(w / 4.9)
    for (let i = 0; i < bays; i++)
      box(((i + 0.5) / bays - 0.5) * w, 7.023, -0.028, w / bays - 0.039, 0.796, 0.056, '#b6c2cb')
  }
  strip(mx, front, Math.PI, right - left, returns, 22)
  strip(mx, back, 0, right - left, returns, 22)
  for (const s of [-1, 1])
    strip(s < 0 ? left : right, mz, (s * Math.PI) / 2, back - front - returns * 2, 3.53, 26)
}

// LA B23 and both elevations resolve two banks of three. A real recess keeps
// the near rim in front of the blades as the camera crosses the roof.
function well(b, z) {
  const point = (i, r, y) => {
    const a = ((i % 32) * Math.PI) / 16
    return [center + r * Math.cos(a), y, z + r * Math.sin(a)]
  }
  const top = 7.47,
    bottom = deck + 0.014
  for (let i = 0; i < 32; i++) {
    const j = i + 1
    b.quad(
      point(j, 1.96, deck),
      point(i, 1.96, deck),
      point(i, 2.13, top),
      point(j, 2.13, top),
      '#dad9ce',
      0.72,
    )
    b.quad(
      point(i, 2.067, top),
      point(j, 2.067, top),
      point(j, 2.13, top),
      point(i, 2.13, top),
      '#ebece2',
    )
    b.quad(
      point(i, 1.89, bottom),
      point(j, 1.89, bottom),
      point(j, 2.067, top),
      point(i, 2.067, top),
      '#acb1a8',
      0.33,
    )
    b.vertex(center, bottom, z, '#363d40')
    b.vertex(...point(j, 1.89, bottom), '#242c30')
    b.vertex(...point(i, 1.89, bottom), '#242c30')
  }
  // Blade count and pitch are illustrative. Keep them on the static batch.
  for (let i = 0; i < 32; i += 4) {
    b.quad(
      point(i, 0.32, 6.16),
      point(i + 3, 0.32, 6.16),
      point(i + 2, 1.82, 6.27),
      point(i + 0.65, 1.82, 6.19),
      '#797c7a',
      0.65,
    )
  }
  b.cyl(center, 6.13, z, 0.36, 0.32, '#97978f')
  for (const s of [-1, 1]) {
    const dx = 0.638,
      dz = 0.743
    b.box(
      center + s * 2.76,
      6.19,
      z,
      0.195,
      0.2,
      2 * Math.hypot(dx, dz),
      trim,
      -s * Math.atan2(dx, dz),
    )
    for (const u of [-1, 1])
      b.box(center + s * (2.76 - u * dx), 6.07, z + u * dz, 0.21, 0.27, 0.21, silver)
  }
}

function trusses(b) {
  const z = (south + north) / 2
  b.box(center, deck - 0.1, z, 7.07, 0.2, length - 0.58, '#93989a')
  for (const s of [-1, 1]) {
    const edge = center + s * 3.51,
      width = 4.9,
      depth = length - 0.6,
      h = depth / 8
    b.box(edge, 5.83, z, 0.19, 0.3, depth, silver)
    for (const y of [6.48, 6.98]) b.box(edge, y, z, 0.059, 0.057, depth, silver)
    for (let i = 0; i <= 16; i++)
      b.box(edge, 6.46, z - depth / 2 + (i * h) / 2, 0.057, 1.08, 0.057, silver)
    const x = edge + (s * width) / 2
    for (let i = 0; i <= 8; i++) {
      const v = z - depth / 2 + i * h
      b.box(x, 6.02, v, width, 0.2, 0.144, silver)
      if (i < 8)
        b.box(
          x,
          5.98,
          v + h / 2,
          Math.hypot(h, width),
          0.14,
          0.11,
          silver,
          (i % 2 ? 1 : -1) * s * Math.atan2(h, width),
        )
    }
    for (let i = 0; i <= 6; i++) {
      const v = z - depth / 2 + (i * depth) / 6
      b.box(center + s * 4.02, 2.98, v, 0.25, 5.94, 0.21, '#647079')
    }
  }
}

export function coolingTowers(b) {
  const x = (west + east) / 2,
    z = (north + south) / 2
  panels(b, west, z, -Math.PI / 2, length, 7, (i) => i > 0)
  panels(b, x, south, 0, span, 4, (i) => i < 3)
  panels(b, east, z, Math.PI / 2, length, 7, () => false)
  panels(b, x, north, Math.PI, span, 4, () => false)
  b.box(east, -0.27, 380.64, 0.044, 1.06, 1.98, '#4d575e')
  for (let k = 0; k < 7; k++)
    b.box(east + 0.017, -0.7 + 0.145 * k, 380.64, 0.04, 0.067, 1.96, steel)
  // Close the inner face and deepen the shaded side wells.
  b.box(x, -1.95, z, span - 0.12, 4.35, length - 0.12, '#363e43')
  b.box(x, 2.91, z, 6.94, 6.01, length - 0.62, '#575e64')
  for (const side of [-1, 1]) {
    b.box(x + side * (span / 2 - 0.21), 3.36, z, 0.19, 6.36, length - 0.3, '#697278')
    b.box(x, 3.36, z + side * (length / 2 - 0.21), span - 0.39, 6.36, 0.19, '#67727a')
  }
  crown(b)
  trusses(b)
  for (let i = 0; i < 6; i++) well(b, 360.15 + i * 4.33 + (i >= 3 ? 0.86 : 0))
}
