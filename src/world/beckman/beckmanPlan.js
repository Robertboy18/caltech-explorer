// Caltech Event Productions stage dimensions, projection offsets and seating
// chart. The origin, arc radius, row spacing and rake are estimates. Keep the
// sight lines, floor heights and collision strips in the same radial frame.
const ft = 0.3048
const screen = -12.95
export const stage = {
  height: (16 * ft) / 12,
  width: 43 * ft,
  opening: 17 * ft,
  depth: 24 * ft,
  wingDepth: 8 * ft,
  rear: -15.62,
  screen,
  screenHeight: 15 * ft,
  screenWidth: 30 * ft,
  projector: screen + 60 * ft,
  booth: screen + 90 * ft,
}
export const halfWidth = 16.1,
  halfDepth = 16
const origin = -26.6
const first = 20.33
const pitch = 0.843
const aisle = 1.38
const spacing = 0.515

// Rows A–X omit I and Q. Counts read from the seating chart, from the
// 100s out to the 300s. W/X retain the unseated area on house right.
const center = [6, 7, 8, 8, 9, 9, 10, 11, 11, 12, 12, 12, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13]
const side = [6, 6, 7, 8, 8, 8, 9, 9, 10, 10, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12, 12, 13]
const outer = [5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 5, 5, 5, 4, 3, 2, 1, 0, 0, 0, 0]
const backRadius = first + pitch * (center.length - 1)

export function heightAt(x, z) {
  const radius = Math.hypot(x, z - origin)
  return Math.max(0, Math.min(backRadius - first + 0.56, radius - first + 0.56)) * 0.096
}
function row(name, r, y, middle, paired, left, right, omitRight = false, consoleSeats = 0) {
  const inner = (middle * spacing) / 2
  const edge = inner + aisle + paired * spacing
  const blocks = [
    { start: -edge - aisle - left * spacing, n: left },
    { start: -edge, n: paired },
    { start: -inner + consoleSeats * spacing, n: middle - consoleSeats },
    { start: inner + aisle, n: omitRight ? 0 : paired },
    { start: edge + aisle, n: right },
  ]
  return {
    name,
    r,
    y,
    spacing,
    blocks,
    aisles: [-edge - aisle / 2, -inner - aisle / 2, inner + aisle / 2, edge + aisle / 2],
  }
}

export const orchestra = [...'ABCDEFGHJKLMNOPRSTUVWX'].map((name, i) => {
  const radius = first + pitch * i
  const right = outer[i] - (i < 2 || i === 3 || i === 4 ? 1 : 0)
  return row(
    name,
    radius,
    heightAt(0, origin + radius),
    center[i],
    side[i],
    outer[i],
    right,
    i >= 20,
  )
})

export const balcony = [...'ABCDEFG'].map((name, i) => {
  const wing = [6, 6, 5, 4, 2, 1, 0][i]
  return row(
    name + name,
    stage.projector - origin + 1.2 + i * 0.94,
    5.52 + i * 0.289,
    i < 3 ? 12 : 13,
    i < 4 ? 12 : 13,
    wing,
    wing,
    false,
    i > 4 ? 5 : 0,
  )
})

export function balconyEdge(x) {
  const radius = stage.projector - origin
  return origin + Math.sqrt(radius * radius - x * x)
}

export function seatPoint(row, offset) {
  const angle = offset / row.r
  return [row.r * Math.sin(angle), origin + row.r * Math.cos(angle)]
}
export function aislePoint(row, i) {
  return seatPoint(row, row.aisles[i])
}

// Only the nearest two radial rows can touch the visitor. Leave the balcony
// visual only until a public path to the upper floor is documented.
export function seatBlocks(x, z) {
  const r = Math.hypot(x, z - origin)
  if (r < first - 0.52 || r > backRadius + 0.52) return false
  const index = Math.floor((r - first) / pitch)
  const angle = Math.atan2(x, z - origin)
  for (let i = index; i <= index + 1; i++) {
    const row = orchestra[i]
    if (!row || Math.abs(row.r - r) > 0.52) continue
    const u = angle * row.r
    for (const { start, n } of row.blocks)
      if (n && u > start - 0.23 && u < start + n * spacing + 0.23) return true
  }
  return false
}
