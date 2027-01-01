// USGS LA B23 cross sections in scene metres. The survey resolves the
// ridges and their direction. Roof edges, thicknesses and voids below the
// higher canopies are estimates against Facilities footprints and photos.
function roof(l, t, r, d, eave, peak = eave, shape = 'hip', bottom = eave - 0.22) {
  const run = Math.min(r - l, d - t) / 2
  const u = shape === 'gableZ' || shape === 'shed' ? 0 : shape === 'gableX' ? (r - l) / 2 : run
  const v =
    shape === 'gableX' ? 0 : shape === 'gableZ' ? (d - t) / 2 : shape === 'shed' ? d - t : run
  return { l, t, r, d, eave, peak, bottom, u, v, shed: shape === 'shed' }
}

const dome = { x: 257.45, z: -260.55, y: 7.86, r: 3.09, h: 3.04 }
function plan(sections, cap) {
  const min = (k) => Math.min(...sections.map((s) => s[k]))
  const max = (k) => Math.max(...sections.map((s) => s[k]))
  return {
    sections,
    cap,
    limits: [min('l'), min('t'), max('r'), max('d')],
    floor: min('bottom'),
    peak: Math.max(max('peak'), cap ? cap.y + cap.h : 0),
  }
}

const facilities = plan([
  roof(151.22, -46.07, 198.94, -28.96, 4.01, 6.035),
  roof(164.91, -65.14, 179.74, -37.48, 4.04, 5.88, 'gableX'),
  roof(192.55, -47.74, 207.6, -44.12, 3.74),
  roof(169.72, -49.46, 174.97, -46.79, 7.19, 7.19, 'hip', 5.12),
])
// The two projecting end wings meet a taller hip over the work bays.
// Narrow, nearly level strips cover the service walks to east and west.
const personnel = plan([
  roof(171.44, -126.97, 197.7, -57.64, 5.31, 8.58),
  roof(183.95, -126.98, 211.77, -106.64, 5.33, 7.89),
  roof(184.01, -78.52, 211.86, -57.56, 5.36, 7.96),
  roof(169.14, -122.99, 172.61, -65.04, 5.4),
  roof(197.3, -106.8, 204.37, -78.36, 5.35),
  roof(180.27, -108.71, 188.3, -103.8, 9, 9, 'hip', 7.21),
  roof(180.29, -81.69, 188.1, -77.87, 8.85, 8.85, 'hip', 7.22),
])
const satellite = plan(
  [
    roof(258.73, -273.55, 262.74, -248.27, 6.16),
    roof(253.84, -264.03, 260.88, -257.07, 7.76, 7.76, 'hip', 5.92),
    roof(253.51, -264.04, 260.92, -257.06, 7.93),
    // The laser returns drop to grade between two narrow raised runs.
    // Keep the gap open to the sky, including directly behind the piers.
    roof(255.48, -273.54, 256.56, -264.02, 7.69),
    roof(258.74, -273.54, 259.94, -264.02, 7.69, 7.69, 'hip', 5.94),
    roof(255.48, -257.07, 256.56, -248.3, 7.68),
    roof(258.76, -257.07, 259.94, -248.3, 7.68, 7.68, 'hip', 5.94),
  ],
  dome,
)

export function shopPlan(o) {
  const [l, t, r, d] = o.bounds
  switch (o.code) {
    case '083':
      return facilities
    case '084':
      return personnel
    case '066B':
      if (l < 255) return satellite
      break
    case '135':
      if (r > -280)
        return plan([
          roof(-281.19, -173.86, -270.76, -165.39, 5.88, 8.32, 'hip', 5.02),
          roof(-285.4, -173.84, -281.07, -165.56, 5.23, 5.96, 'gableX'),
          roof(-282.28, -176.49, -275.91, -173.68, 5.21),
        ])
      if (r > -300)
        return plan([
          roof(-300.15, -171.88, -291.86, -165.28, 5.06, 6.12, 'gableZ'),
          roof(-300.11, -177.59, -296.71, -168.58, 5.03, 5.49, 'gableX'),
        ])
      return plan([
        d - t > 4
          ? roof(l - 0.08, t - 0.08, r + 0.08, d + 0.08, 5.47, 5.75, 'shed')
          : roof(l - 0.06, t - 0.06, r + 0.06, d + 0.06, 5.03),
      ])
  }
}

export function shopHeight(plan, x, z, eye = Infinity) {
  let h = -Infinity
  for (const { l, t, r, d, bottom, eave, peak, u, v, shed, east } of plan.sections) {
    if (x < l || x > r || z < t || z > d || eye < bottom) continue
    const k = Math.min(
      1,
      u ? (east ? x - l : Math.min(x - l, r - x)) / u : 1,
      v ? (shed ? z - t : Math.min(z - t, d - z)) / v : 1,
    )
    h = Math.max(h, eave + (peak - eave) * k)
  }
  const c = plan.cap
  if (c) {
    const q = 1 - ((x - c.x) ** 2 + (z - c.z) ** 2) / c.r ** 2
    if (q >= 0 && eye >= c.y) h = Math.max(h, c.y + c.h * Math.sqrt(q))
  }
  return h
}

// Each roof volume is the intersection of the eave rectangle, the
// soffit and up to four inclined planes. Clip a label ray against those
// half-spaces, including grazing hits far from the middle of a long roof.
export function crossesShop(plan, eye, dx, dy, dz, start, end) {
  let a, b
  function above(value, slope) {
    if (!slope) return value >= 0
    if (slope > 0) a = Math.max(a, -value / slope)
    else b = Math.min(b, -value / slope)
    return a < b
  }
  const { x, y, z } = eye
  for (const { l, t, r, d, bottom, eave, peak, u, v, shed, east } of plan.sections) {
    a = start
    b = end
    const base = eave + 0.45 - y,
      rise = peak - eave
    if (
      !above(x - l, dx) ||
      !above(r - x, -dx) ||
      !above(z - t, dz) ||
      !above(d - z, -dz) ||
      !above(y - bottom, dy) ||
      !above(base + rise, -dy)
    )
      continue
    if (
      u &&
      !(
        above(base + (rise * (x - l)) / u, (rise * dx) / u - dy) &&
        (east || above(base + (rise * (r - x)) / u, (-rise * dx) / u - dy))
      )
    )
      continue
    if (
      v &&
      !(
        above(base + (rise * (z - t)) / v, (rise * dz) / v - dy) &&
        (shed || above(base + (rise * (d - z)) / v, (-rise * dz) / v - dy))
      )
    )
      continue
    return true
  }
  if (!plan.cap) return false
  const c = plan.cap
  a = start
  b = end
  if (!above(y - c.y - 0.45, dy)) return false
  const X = (x - c.x) / c.r,
    Z = (z - c.z) / c.r,
    Y = (y - c.y - 0.45) / c.h
  const u = dx / c.r,
    v = dz / c.r,
    w = dy / c.h
  const k = Math.max(a, Math.min(b, -(X * u + Z * v + Y * w) / (u * u + v * v + w * w)))
  return (X + k * u) ** 2 + (Z + k * v) ** 2 + (Y + k * w) ** 2 <= 1
}
