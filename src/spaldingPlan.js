// Keith Spalding. Unlike the terrace sill and cap, these levels are world Y.
// The deck outline follows the overhanging fascia. The Facilities aerial
// sets out its steps. LA-B23 constrains the heights, including the modules.
export const spaldingDeck = 12.69,
  eave = 11.64
export const projections = [
  [-162, -158.47, 230.68, 237.38],
  [-210.8, -214.23, 230.73, 237.45],
]
export const spaldingEntry = {
  x: -161.42,
  z: 229.415,
  dx: 0,
  dz: 1,
  half: 1.06,
  height: 2.6,
}

const tier = (l, t, r, d, deck, top = deck) => ({ l, t, r, d, deck, top })
export const spaldingRim = tier(-214.25, 221.165, -158.55, 246.915, spaldingDeck, 13.08)
export const northStep = tier(-192.62, 222.27, -171.39, 230.53, 16.51, 16.82)
export const middleStep = tier(-201.55, 230.53, -171.39, 237.48, 17.18, 17.49)
export const southStep = tier(-194.34, 237.48, -178.66, 242.37, 16.04, 16.36)
export const spaldingTiers = [
  middleStep,
  northStep,
  southStep,
  tier(-199.76, 227.16, -192.62, 229.87, 15.79),
  tier(-169.53, 225.38, -165.3, 228.68, 14.41),
]
// Two staggered rows in the Facilities aerial. The pale discs and low
// saddle seats on a black frame are visible in the package pickup film.
export const terrace = [
  [-154.8, 235.74],
  [-151.44, 236.59],
  [-148.19, 236.65],
  [-155.22, 239.92],
  [-152.49, 239.95],
  [-148.32, 239.98],
]
export const canopyHeight = 2.45
export function terraceSeat(x, z, h, pad) {
  return (
    x > -158 &&
    x < -145 &&
    z > 232 &&
    z < 243 &&
    h < canopyHeight &&
    terrace.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < (1.17 + pad) ** 2)
  )
}

function covers(t, x, z, pad) {
  return x >= t.l - pad && x <= t.r + pad && z >= t.t - pad && z <= t.d + pad
}

function onCap(x, z, pad) {
  for (const [wall, edge, t, d] of projections) {
    if (
      x >= Math.min(wall, edge) - 0.05 - pad &&
      x <= Math.max(wall, edge) + 0.05 + pad &&
      z >= t - 0.05 - pad &&
      z <= d + 0.05 + pad
    )
      return true
  }
  return false
}

function onWall(x, z, pad) {
  return x >= -212.8 - pad && x <= -160 + pad && z >= 222.62 - pad && z <= 245.46 + pad
}

export function spaldingHeight(b, x, z, eye = Infinity, pad = 0) {
  if (eye < eave && !onWall(x, z, pad) && onCap(x, z, pad)) return b.base + 4.18
  for (const t of spaldingTiers) if (covers(t, x, z, pad)) return t.top
  return spaldingRim.top
}

export const sillLevel = 5.42,
  bayEnd = 5.82,
  baySide = 6.29

// Work in wall coordinates. Above the stone sill a flyer can pass
// between the thin cheeks in front of the inset black glass.
function windowContact(x, z, bottom, top, pad) {
  const level = sillLevel + 2.08
  if (bottom >= level + 0.034 || top < sillLevel - 0.042) return
  const side = Math.abs(x + 186.4) - 26.4,
    front = Math.abs(z - 234.04) - 11.42
  const end = side > front
  const depth = end ? side : front
  if (depth > 0.585 + pad) return
  const spacing = end ? bayEnd : baySide,
    along = end ? Math.abs(z - 234.04) : Math.abs(x + 186.4)
  const centre = end
    ? Math.round(along / spacing) * spacing
    : (Math.floor(along / spacing) + 0.5) * spacing
  if (centre > (end ? bayEnd + 0.001 : 3.51 * baySide)) return
  const u = Math.abs(along - centre)
  if (u <= 1.38 + pad && depth <= 0.496 + pad) {
    if (top >= level - 0.034) return level + 0.034
    if (bottom < sillLevel + 2.05 && (u >= 1.301 - pad || depth <= 0.183 + pad))
      return sillLevel + 2.05
  }
  if (u <= 1.41 + pad && bottom < sillLevel + 0.042) return sillLevel + 0.042
}

// Keep the covered slot open between the entrance caps and the high eave.
// The recesses at ground level are spanned by the upper storeys.
export function spaldingContact(b, x, z, bottom, top, pad = 0.22) {
  if (
    bottom >= middleStep.top + 0.45 ||
    x < -214.28 - pad ||
    x > -158.42 + pad ||
    z < spaldingRim.t - pad ||
    z > spaldingRim.d + pad
  )
    return
  if (
    (top >= eave && covers(spaldingRim, x, z, pad)) ||
    (top >= b.base + 3.8 && onWall(x, z, pad))
  ) {
    const level = spaldingHeight(b, x, z, Infinity, pad)
    if (bottom < level + 0.45) return level
  }
  if (
    top >= b.base + 2.49 &&
    bottom < b.base + 3.8 &&
    x >= -162 - pad &&
    x <= -161.135 + pad &&
    Math.abs(z - spaldingEntry.z) < 1.265 + pad
  )
    return spaldingHeight(b, x, z)
  const frame = windowContact(x, z, bottom, top, pad)
  if (frame !== undefined) return frame
  if (bottom < b.base + 4.18 && onCap(x, z, pad)) return b.base + 4.18
}
