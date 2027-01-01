// Radii and stripe widths are estimates in metres, not survey dimensions.
const inner = 17.84,
  outer = 24,
  curb = 23.75,
  column = 21.55,
  stripe = 0.25,
  notch = 0.04, // Half the blunt tip of graphite between two arms.
  sectors = 32,
  half = Math.PI / sectors
const ivory = '#fff7e9',
  graphite = '#6b6a68'

// Points are [across, outward] from the drum's axis, for the half sector to
// the right of a column. Each arm runs from the column to the sector corner.
function arm(r) {
  const u = r * Math.sin(half),
    v = r * Math.cos(half),
    run = Math.abs(v - column),
    width = stripe * Math.hypot(1, u / run),
    slope = (u - width / 2) / run,
    near = u - width
  return {
    width,
    slope,
    corner: [u, v],
    side: [near, Math.sqrt(r * r - near * near)],
    middle: [0, r],
    tip: column + Math.sign(v - column) * (width / 2 + notch) / slope,
  }
}

const low = arm(inner),
  high = arm(curb)
// The facing edges of the inner and outer arms meet beside the column.
const drop = (high.width - low.width) / 2 / (high.slope + low.slope)
const fork = [low.width / 2 + low.slope * drop, column - drop]
const base = [0, column]
const rim = ([u, v]) => [(u * outer) / curb, (v * outer) / curb]

// Neighbours share whole edges, so the single plane has no overlaps or cracks.
const pieces = [
  [base, fork, [notch, low.tip], [0, low.tip], ivory],
  [base, [0, high.tip], [notch, high.tip], fork, ivory],
  [fork, low.corner, low.side, [notch, low.tip], ivory],
  [[notch, high.tip], high.side, high.corner, fork, ivory],
  [[0, low.tip], [notch, low.tip], low.side, low.middle, graphite],
  [[0, high.tip], high.middle, high.side, [notch, high.tip], graphite],
  [rim(high.middle), rim(high.side), high.side, high.middle, ivory],
  [rim(high.side), rim(high.corner), high.corner, high.side, ivory],
]

// Lay the walk around the drum with its top at y.
export function auditoriumApron(b, x, y, z) {
  for (let i = 0; i < sectors; i++) {
    const place = (n, s, [u, v]) => {
      const t = (2 * n + 1) * half
      return [
        x + v * Math.sin(t) + s * u * Math.cos(t),
        y,
        z + v * Math.cos(t) - s * u * Math.sin(t),
      ]
    }
    for (const [p, q, r, w, color] of pieces)
      for (const s of [-1, 1]) {
        // Mirroring reverses the winding, so swap two corners back.
        const [second, fourth] = s > 0 ? [q, w] : [w, q]
        b.quad(place(i, s, p), place(i, s, second), place(i, s, r), place(i, s, fourth), color)
      }
    // One graphite diamond fills the gap between neighbouring columns.
    b.quad(
      place(i, 1, fork),
      place(i, 1, high.corner),
      place(i + 1, -1, fork),
      place(i, 1, low.corner),
      graphite,
    )
  }
}
