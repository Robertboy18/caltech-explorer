// Broad Center's two long wing axes are not quite parallel to the grid.
// Heights are in the survey datum. Reuse the spacing of the metalwork
// when deciding whether the camera can pass under a shade.
import { corner } from './broadLanding.js'

export const stairLights = [
  [7.2, 9.35, 3],
  [9.6, 14.16, 6],
  [14.5, 18.8, 6],
]
export const westLights = [
  [5.68, 8.2],
  [10.5, 12.35],
  [15.4, 17.25],
]
export const firstShade = -240.39 - corner.north,
  shadePitch = 3.05
export const glassTurn = 1.425,
  glassSide = 1.33

const north = Math.hypot(45.69, 0.05),
  west = Math.hypot(26.92, 0.03)
export const eastLight = 1.4
const deck = 19.462
const { width, depth } = corner

function light(offset, out, span, bottom, top, pad) {
  if (offset > span / 2 + 0.05 + pad || out < -pad || out > 0.131 + pad) return
  for (const [sill, head] of stairLights) {
    if (bottom <= head + 0.05 && top >= sill - 0.05) return head + 0.05
  }
}

function rim(u, s, length, end, bottom, top, pad, roof = deck) {
  if (bottom > roof + 0.87 || top < roof + 0.2) return
  // Rail posts stand on the coping just inside the face.
  if (
    u >= -0.025 - pad &&
    u <= length + 0.025 + pad &&
    Math.abs(s + 0.12) <= 0.03 + pad &&
    bottom <= roof + 0.87 &&
    top >= roof + 0.32
  )
    return roof + 0.87
  const reach = pad + (end ? 0.25 : -0.25)
  if (u >= -reach && u <= length + reach && Math.abs(s) <= 0.25 + pad && bottom <= roof + 0.32)
    return roof + 0.32
}

export function stairContact(x, z, bottom, top, pad) {
  if (
    x < -171.92 ||
    x > -166.38 ||
    z < -250.58 ||
    z > -246.84 ||
    top < 7.15 ||
    bottom > deck + 1.87
  )
    return
  const u = -166.84 - x,
    s = -247.33 - z + (0.01 * u) / 4.61
  const side = -247.32 - z,
    out = x + 171.45 + (0.01 * side) / 2.79
  return (
    light(Math.abs(u - eastLight), s, 2, bottom, top, pad) ??
    rim(u, s, 4.61, true, bottom, top, pad, deck + 1) ??
    rim(side, out, 2.79, false, bottom, top, pad, deck + 1)
  )
}

export function wingContact(x, z, bottom, top, pad) {
  const roof = deck
  if (x < -218.5 || x > -209 || z < -250.6 || z > -222.9 || top < 5.63 || bottom > roof + 0.87)
    return
  const dx = x - corner.west,
    dz = z - corner.north
  const u = (26.92 * dz + 0.03 * dx) / west,
    s = (0.03 * dz - 26.92 * dx) / west
  const v = (45.69 * dx - 0.05 * dz) / north,
    t = (-45.69 * dz - 0.05 * dx) / north
  if (top >= roof + 0.2) {
    const edge =
      rim(u - depth, s, west - depth, false, bottom, top, pad) ??
      rim(u, s + width, depth, false, bottom, top, pad) ??
      rim(v, t + depth, width, true, bottom, top, pad) ??
      rim(v - width, t, 7.44 - width, true, bottom, top, pad)
    if (edge !== undefined) return edge
  }
  if (u < depth + 3)
    return (
      light(Math.abs(u - depth - glassSide), s, 2.12, bottom, top, pad) ??
      light(Math.abs(v - glassTurn), t + depth, 2.39, bottom, top, pad)
    )
  if (s < -pad || s > 1.02 + pad) return
  const bay = Math.round((u - firstShade) / shadePitch)
  const offset = Math.abs(u - firstShade - bay * shadePitch) - pad
  if (bay < 0 || bay > 5 || offset > 0.725) return
  for (const [sill, head] of westLights) {
    if (top < sill - 0.05 || bottom > head + 0.02) continue
    if (s <= 0.185 + pad && offset <= 0.69) return head + 0.02
    if (offset <= 0.71 && s <= 0.32 + pad && bottom <= sill + 0.05) return sill + 0.05
    // The blades and thin bars slope out 91 cm and down 108 cm.
    const high = head - 1.08 * Math.max(0, (s - 0.11 - pad) / 0.91) + 0.018
    const low = head - 1.08 * Math.min(1, (s - 0.07 + pad) / 0.91) - 0.018
    if (bottom <= high && top >= low) return high
    if (
      offset <= 0.655 &&
      offset + 2 * pad >= 0.607 &&
      top >= head - 1.093 &&
      bottom <= head - 1.047
    )
      return head - 1.047
  }
}
