// West of Norman Bridge, looking across the service lane. The filmed
// lower courses agree with the 1.5 m and 5 m bands of survey returns.
// The top of the lattice is obscured. Keep the existing high window row.
export function bridgeWestWall(b, o, len, plane, box, pos, ground) {
  const y = (absolute) => absolute - o.base
  const bay = len / 10,
    center = 4.5 * bay
  const belt = y(1.48)
  plane(0, -4, len, belt + 4, 0.02, '#aaa79f')
  box(len / 2, belt, len + 0.025, 0.094, 0.069, 0.16, '#d1c8bc')
  box(len / 2, belt - 0.084, len + 0.025, 0.045, 0.043, 0.106, '#8c887f')
  box(len / 2, o.h - 0.43, len + 0.025, 0.15, 0.27, 0.6, '#b59f88')
  box(len / 2, o.h - 0.7, len + 0.025, 0.1, 0.15, 0.34, '#aa9581')

  // Stagger the joints in the gray stone courses. Behind the steel
  // frames, below sill height at the base of the service ramp.
  b.fine(() => {
    for (let row = 0; row < 7; row++) {
      const v = belt - 0.13 - 0.37 * row
      plane(0, v - 0.011, len, 0.011, 0.026, '#817e76')
      for (let u = 0.57 + (row % 2) * 0.55; u < len; u += 1.1)
        plane(u, v - 0.37, 0.011, 0.36, 0.026, '#848179')
    }
  })

  const sash = (u, v, w, h, rows) => {
    const pane = (a, r, width, height, depth, color) =>
      plane(a - width / 2, r, width, height, depth, color)
    pane(u, v - 0.06, w + 0.13, h + 0.12, 0.041, '#393331')
    pane(u, v, w, h, 0.06, '#333842')
    for (const bar of [-1, 0, 1]) pane(u + (bar * w) / 4, v, 0.043, h, 0.085, '#292729')
    for (let i = 1; i < rows; i++) pane(u, v + (h * i) / rows, w, 0.036, 0.09, '#292729')
    box(u, v - 0.068, w + 0.19, 0.059, 0.09, 0.19, '#a49d90')
  }
  for (let k = 0; k < 10; k++) {
    const u = (k + 0.5) * bay
    const [x, , z] = pos(u, 0, 0.45)
    // The north end of the lane climbs back toward the Arms crossing.
    const sill = Math.max(y(-0.41), y(ground(x, z) + 0.39))
    const clear = Math.min(1.09, belt - 0.19 - sill)
    if (clear > 0.2) sash(u, sill, 1.04, clear, 3)
    sash(u, y(2.5), 1.02, 1.95, 5)
    sash(u, (o.h * 2) / 3 + 0.76, 1.11, 2.16, 5)
  }
  // Small weathered plaque on the stone between the two lower sashes.
  const plaque = 146.59 - pos(0, 0, 0)[2]
  box(plaque, y(0.1), 0.58, 0.58, 0.041, 0.062, '#a98a55')
  plane(plaque - 0.264, y(-0.164), 0.528, 0.528, 0.083, '#684f3d')
  b.fine(() => {
    for (let j = 0; j < 7; j++) {
      const w = [0.18, 0.28, 0.2, 0.37, 0.4, 0.3, 0.22][j]
      plane(plaque - w / 2, y(0.284 - j * 0.055), w, j < 3 ? 0.023 : 0.012, 0.091, '#c7b18b')
    }
  })
  box(center, y(4.95), 3 * bay, 0.112, 0.127, 0.278, '#c2b19e')
  plane(center - bay * 1.25, y(6.15), bay * 2.5, 2.23, 0.035, '#baab9d')
  // A pair of shaded lights above each tall sash. Use a single
  // continuous profile, with a pointed top and bottom to each light.
  const pitch = bay / 8
  function diamond(u, v, depth, color) {
    const path = [0.018, 0.25, 0.75, 1, 0.75, 0.25, 0.018]
    const point = (j, s) => pos(u + s * path[j] * pitch * 0.477, v + (j - 3) * 0.091, depth)
    for (let i = 0; i < 6; i++)
      b.quad(point(i, -1), point(i, 1), point(i + 1, 1), point(i + 1, -1), color)
  }
  for (const offset of [-1, 0, 1])
    for (const side of [-1, 1])
      diamond(center + bay * offset + pitch * side * 0.5, y(6.94), 0.052, '#465569')
  b.fine(() => {
    for (let j = -2; j <= 4; j++)
      for (let col = -10; col < 10 - (j & 1); col++) {
        if (!j && [0, 8].includes(Math.abs(col + 0.5) - 0.5)) continue
        const v = y(6.94) + j * 0.273
        diamond(center + pitch * (col + 0.5 + (j & 1) * 0.5), v, 0.049, '#e5dace')
      }
  })
  // A single small punched reveal is visible beyond the south jamb.
  plane(center + 2 * bay - 0.424, y(6.22), 0.848, 1.31, 0.03, '#504640')
  plane(center + 2 * bay - 0.352, y(6.24), 0.704, 1.17, 0.052, '#384049')
  plane(center + 2 * bay - 0.015, y(6.24), 0.03, 1.17, 0.07, '#2d2828')
  for (const v of [6.64, 7.04]) plane(center + 2 * bay - 0.352, y(v), 0.704, 0.032, 0.07, '#2d2828')
}
