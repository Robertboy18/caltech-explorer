import { wellHeight } from './instituteWells'

// LA B23 cross sections give a pair of ridges at about 22.5 m relative
// to the campus datum. The outer few bays step down by roughly 40 cm.
const center = 13.86,
  half = 21.43,
  crown = -6.45,
  pitch = 0.207
export const institutePeak = 22.55
const ridge = (end) => institutePeak - (end ? 0.425 : 0)
const rise = (d) => Math.abs(d - crown) * pitch

// Only the cornice, frieze and eaves extend past the ground footprint.
export function inEave(o, x, z, y) {
  const d = Math.abs(x + 131) - 25.605,
    along = Math.abs(z + 166.11)
  if (d < -0.05 || d > 1.35 || along > 35.18) return false
  if (along > half) return d < 0.886 && y >= o.base + 14.27 && y < o.base + 15.04
  const shell = along < 2.44 && y > o.base + 12.39 && y < o.base + 14.98
  return shell || (d < 1.005 && y >= o.base + 13.1 && y < instituteHeight(o, x, z) + 0.45)
}

export function instituteHeight(o, x, z) {
  const along = Math.abs(z + 166.11)
  const across = Math.abs(x + 131) - 25.605
  if (along < half && across >= -12.58) return ridge(along > center) - rise(across)
  return wellHeight(x, z) ?? o.base + o.h + 1.06
}

// The Institute pin stands inside its east tile roof. From the air, lift
// the label above the ridge.
export function pinHeight(l, ground, flying) {
  return flying && l.name === 'Beckman Institute' ? institutePeak + .75 : ground(l.x, l.z) + l.h
}

// The flat roof must stop behind the upper windows. Cutting only the wall
// leaves a visible horizontal strip across the recessed colonnade.
export function galleryOutline(p) {
  return p.flatMap(([x, z], i) => {
    if (i % 2) return [[x, z]]
    const [X, Z] = p[i + 1]
    const length = Math.hypot(X - x, Z - z)
    const a = (X - x) / length,
      c = (Z - z) / length
    const point = (u, d) => [x + (length / 2 + u) * a - c * d, z + (length / 2 + u) * c + a * d]
    return [
      [x, z],
      point(-center, 0),
      point(-center, -1.49),
      point(center, -1.49),
      point(center, 0),
    ]
  })
}

export function galleryRoof(b, base, mid, pos, box) {
  const plaster = '#f0dfc9',
    sandstone = '#c3ab8d'
  function section(a, c, end) {
    const width = c - a,
      centerU = mid + (a + c) / 2
    const y = ridge(end) - base
    const point = (u, d, drop = 0) => pos(mid + u, y - rise(d) - drop, d)
    // Close the ridge, soffits and returns above the flat equipment deck.
    for (const [d, wall] of [
      [0.93, -1.26],
      [-12.57, -11.94],
    ]) {
      const edge = y - rise(d)
      const eave = d > 0 ? d - 0.12 : d + 0.12
      b.quad(point(a, d), point(c, d), point(c, crown), point(a, crown), '#a85d42')
      b.quad(point(a, d), point(c, d), point(c, d, 0.123), point(a, d, 0.123), '#745043')
      box(centerU, edge - 0.185, width, 0.117, eave, 0.235, '#87614d')
      box(
        centerU,
        edge - 0.317,
        width,
        0.16,
        (wall + eave) * 0.5,
        Math.abs(eave - wall) + 0.12,
        sandstone,
      )
      const top = edge - 0.229
      box(centerU, (top + 14.43) * 0.5, width - 0.015, top - 14.43, wall, 0.334, plaster)
      for (const u of [a, c]) {
        const bottom = end ? 15.32 : 14.54
        const r = end ? d : wall
        b.quad(
          point(u, d),
          point(u, crown),
          pos(mid + u, bottom, crown),
          pos(mid + u, bottom, r),
          plaster,
        )
      }
    }
    box(centerU, y - 0.035, width, 0.116, crown, 0.232, '#884e3a')
    if (end) box(centerU, 15.374, width, 1.01, -0.62, 1.238, plaster)
  }
  section(-half, -center, true)
  section(-center, center, false)
  section(center, half, true)
}
