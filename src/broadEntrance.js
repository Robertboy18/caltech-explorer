// Broad Center 096, surveyed north edge, from east to west. The
// entrance is aligned with the open walk. Distances are in metres.
// s is positive out into the garden. Heights are in the campus datum.
import { stairContact, wingContact } from './broadWest.js'

const X = -171.46,
  Z = -250.11
const L = Math.hypot(45.69, 0.05)
const a = -45.69 / L,
  c = 0.05 / L
export const center = 20.09
export const recess = { left: center - 1.08, right: center + 1.08, width: 2.16, back: -2.3 }
export const canopy = { half: 4.5, front: 2.2, under: 7.46, side: 7.6, crown: 8.17, segments: 8 }
export const pitch = 2.93,
  bays = 6,
  innerHead = 7.2
export const rows = [
  [5.68, 8],
  [10.53, 12.09],
  [15.43, 16.94],
]
const wallU = (x, z) => a * (x - X) + c * (z - Z)
const out = (x, z) => a * (z - Z) - c * (x - X)
const point = (u, s) => [X + a * u - c * s, Z + c * u + a * s]
const { left, right, back } = recess
const hardware = back + 0.185
export const notch = [point(left, 0), point(left, back), point(right, back), point(right, 0)]

// Leave the handles solid at the back. The visual slot continues up to
// the roof, with one projecting canopy across its open front.
export function broadRecess(x, z) {
  if (z < -250.2 || z > -247.9 || x < -193 || x > -190) return false
  const u = wallU(x, z)
  return u > left && u < right && out(x, z) > hardware
}

export function broadPassage(x, z) {
  if (x > -217.35 && x < -212.31 && z > -251.12 && z < -247.33) return true
  if (x < -197 || x > -186 || z < -251.1 || z > -247.7) return false
  // Let visitors round either jamb. Flare the clearance back out along
  // the face so the ordinary wall margin resumes beyond the canopy.
  const u = Math.abs(wallU(x, z) - center)
  const s = out(x, z)
  return s > back && s < 1 && u < Math.min(canopy.half, 1.6 + 3.2 * Math.max(0, s))
}

export function hoodRise(u) {
  const step = canopy.segments / 2
  const m = Math.min(step, (Math.abs(u) * step) / canopy.half)
  const k = Math.floor(m)
  // Linear interpolation on the actual eight sloped cap panels.
  const squared = k * k + (2 * k + 1) * (m - k)
  return canopy.crown - ((canopy.crown - canopy.side) * squared) / (step * step)
}

export function hoodHeight(x, z, pad = 0) {
  const s = out(x, z)
  if (s < -pad || s > canopy.front + pad) return
  const distance = Math.abs(wallU(x, z) - center) - pad
  if (distance <= canopy.half) return hoodRise(Math.max(0, distance))
}

// Project the 36 raised frames, lights and sill lips, using the same
// row heights and horizontal pitch as the metal cladding.
export function broadContact(x, z, bottom, top, pad = 0.12) {
  if (x > -172) return stairContact(x, z, bottom, top, pad)
  if (x < -209) {
    const hit = wingContact(x, z, bottom, top, pad)
    if (hit !== undefined) return hit
  }
  if (x < -211 || x > -171 || z < -253 || z > -249 || top < 5.5 || bottom > 17.1) return
  let cap
  if (top >= canopy.under && bottom <= canopy.crown) {
    const crest = hoodHeight(x, z, pad)
    if (bottom <= crest) cap = crest
  }
  const s = out(x, z)
  if (s < -pad || s > 0.21 + pad) return cap
  const u = Math.abs(wallU(x, z) - center),
    k = Math.round(u / pitch)
  const d = Math.abs(u - k * pitch) - pad
  if (!k || k > bays || d > 0.75) return cap
  for (const [sill, head] of rows) {
    const high = sill === rows[0][0] && k <= 2 ? innerHead : head
    if (bottom > high + 0.16 || top < sill - 0.16) continue
    if (s <= 0.03 + pad) cap = Math.max(cap ?? 0, high + 0.16)
    if (d > 0.57) continue
    if (s <= 0.115 + pad && top >= sill - 0.08 && bottom <= high + 0.08)
      cap = Math.max(cap ?? 0, high + 0.08)
    if (top >= sill - 0.13 && bottom <= sill - 0.08) cap = Math.max(cap ?? 0, sill - 0.08)
  }
  return cap
}

// The coarse room roof grid leaves out the two reveals and the door
// back. Inscribe three strips inside the slightly rotated wall.
export function broadPanels(solid, b) {
  const top = b.base + b.h + 0.32 + 0.45
  function strip(u, v, start, end) {
    const [l] = point(v, start),
      [r] = point(u, end)
    const [, t] = point(v, end),
      [, d] = point(u, start)
    solid(l, r, t, d, top)
  }
  strip(center - 4, left, -4, 0)
  strip(right, center + 4, -4, 0)
  strip(center - 4, center + 4, -4, hardware)
}
