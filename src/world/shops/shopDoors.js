// West at Facilities and south at HR are negative u.
// Depth goes outward, starting at the mapped wall. The B23 terrace and
// sidewalk samples anchor the rise independently of the terrain below it.
const ink = '#403937',
  cream = '#e4d6b9',
  glass = '#27343b',
  bronze = '#65432c'
export function officeSteps(b, x, z, hr) {
  const [width, lanes, count, depth, run, top, foot] = hr
    ? [5.7, 3, 6, 5.51, 2.38, 1.44, 0.61]
    : [2.88, 1, 3, 1.18, 0.94, 0.9, 0.435]
  const at = (u, d) => (hr ? [x + d, z - u] : [x + u, z + d])
  const yaw = hr ? Math.PI / 2 : 0
  const tread = run / count,
    rise = (top - foot) / count
  function block(u, d, height, w, h, D, color, solid = false) {
    const [a, c] = at(u, d)
    b.box(a, height - h / 2, c, w, h, D, color, yaw)
    if (solid) b.contacts?.box(a, c, w, D, yaw, height - h, height)
  }
  function slab(d, height, w, D, color) {
    const [a, c] = at(0, d)
    b.tread(a, height - 0.53, c, w, 1.06, D, color, yaw)
  }
  slab(depth / 2, top, hr ? width : 7.02, depth + 0.012, '#c2b5a1')
  for (let k = 0; k < count; k++) {
    const y = top - k * rise,
      d = depth + (k + 0.5) * tread
    slab(d, y, width, tread + 0.002, hr ? (k % 2 ? '#975e46' : '#9f6449') : '#cdbfab')
    // Thin nosing with a darker joint just beneath it.
    block(0, d + tread / 2 + 0.016, y - 0.003, width, 0.034, 0.034, hr ? '#b47d60' : '#ded1bd')
    if (hr)
      for (let j = 1; j < 22; j++)
        block(
          width * (j / 22 - 0.5),
          0.013 + d + tread / 2,
          y - 0.037,
          0.009,
          rise - 0.037,
          0.012,
          '#cd9b78',
        )
  }

  const end = depth + run
  for (let i = 0; i < lanes; i++) {
    const [a, c] = at(width * ((i + 0.5) / lanes - 0.5), end)
    b.steps.flight(a, c, hr ? -1 : 0, hr ? 0 : -1, run, width / lanes, true, { pave: false })
  }
  for (let i = 0; i <= lanes; i++) {
    const u =
      i === 0 ? -0.5 * width + 0.065 : i === lanes ? 0.5 * width - 0.065 : width * (i / lanes - 0.5)
    const rail = hr ? '#605e57' : '#835033'
    const [a, c] = at(u, depth + run * 0.5)
    b.box(
      a,
      (top + foot) / 2 + 0.93,
      c,
      Math.hypot(run, top - foot) + 0.028,
      0.049,
      0.049,
      rail,
      hr ? 0 : -Math.PI / 2,
      -Math.atan2(top - foot, run),
    )
    for (const s of [-1, 1]) {
      const y = s > 0 ? foot : top,
        d = s > 0 ? end : depth,
        reach = hr ? 0.31 : 0.11
      block(u, d + (s * reach) / 2, y + 0.955, 0.049, 0.05, reach, rail)
      block(u, d, y + 0.943, 0.047, 0.961, 0.047, rail)
      if (hr) {
        block(u, d + s * reach, y + 0.943, 0.045, 0.39, 0.045, rail)
        block(u, d + (s * reach) / 2, y + 0.576, 0.046, 0.044, reach, rail)
        const [X, Z] = at(u, d + (s * reach) / 2)
        b.contacts?.box(X, Z, reach, 0.046, 0, y + 0.53, y + 0.953)
      } else block(u, d + s * reach, y + 0.934, 0.044, 0.948, 0.044, rail, true)
    }
  }

  for (const s of [-1, 1]) {
    if (hr) {
      const D = end + 0.37
      block(s * 2.99, D / 2, 1.68, 0.28, 1.28, D, cream, true)
      block(s * 2.99, D / 2, 1.72, 0.31, 0.046, D + 0.024, '#efe1c2')
    } else {
      block(s * 1.615, depth + run * 0.5, 1.11, 0.35, 0.96, run + 0.04, cream, true)
      block(s * 1.615, depth + run * 0.5, 1.145, 0.38, 0.04, run + 0.061, '#d4c6ad')
      block(s * 2.65, depth - 0.067, 1.04, 1.76, 0.92, 0.18, cream, true)
    }
  }
  return top
}

// Match the six upper panes at HR and the wider three-part storefront
// at Facilities. Individual door leaf heights and frame depths are estimates.
export function officeDoor(b, o, box, pos, u, hr) {
  const [x, , z] = pos(u, 0, 0)
  const floor = officeSteps(b, x, z, hr) - o.base
  const frame = hr ? ink : bronze,
    w = hr ? 5.37 : 4.76,
    W = w / 2
  const h = hr ? 3.38 : 2.72,
    head = hr ? 2.22 : 2.25
  const pane = (a, y, width, H, d, D, c) => box(u + a, floor + y, width, H, d, D, c)
  pane(0, h / 2, w + 0.16, h + 0.09, 0.03, 0.08, '#302b25')
  pane(0, h / 2, w, h, 0.087, 0.069, glass)
  for (const s of [-1, 1]) {
    const mid = (s * (W + 0.9)) / 2
    for (const p of [W, 0.9]) pane(s * p, h / 2, 0.071, h, 0.18, 0.125, frame)
    // Light-filtering shades cover only the upper part of each sidelight.
    if (hr) {
      const w = s > 0 ? W - 0.94 : (W - 0.94) / 2
      pane(s > 0 ? mid : mid + w / 2, 2.386, w, 0.53, 0.126, 0.014, '#c4c5b5')
      pane(mid, 2.115, W - 0.9, 0.047, 0.155, 0.072, frame)
    } else {
      pane(mid, head - 0.69, W - 0.94, 1.38, 0.126, 0.012, '#b7af98')
      pane(mid, head - 1.38, W - 0.9, 0.038, 0.157, 0.064, frame)
      pane(mid, 0.48, W - 0.97, 0.68, 0.139, 0.025, '#222e2b')
    }
    if (hr) {
      pane(mid, h / 2, 0.053, h, 0.157, 0.062, frame)
      pane(mid, 0.88, W - 0.9, 0.045, 0.154, 0.065, frame)
      pane(s * 3.57, 2.42, 0.235, 0.61, 0.13, 0.21, '#5d5650')
      pane(s * 3.57, 2.42, 0.18, 0.53, 0.24, 0.056, '#fff1cc')
    }
    pane(mid, 0.08, W - 0.9, 0.16, 0.163, 0.086, frame)
    pane(s * 0.45, 1.05, 0.813, 1.965, 0.13, 0.041, hr ? '#282d30' : '#1f2827')
    pane(s * 0.45, head - 0.1, 0.84, 0.175, 0.177, 0.088, frame)
    pane(s * 0.45, 0.095, 0.84, 0.17, 0.177, 0.094, frame)
    pane(s * 0.45, 1.02, 0.85, 0.07, 0.185, 0.07, frame)
    for (const y of [0.895, 1.21]) pane(s * 0.115, y, 0.041, 0.043, 0.264, 0.146, '#ad9678')
    pane(s * 0.115, 1.05, 0.038, 0.36, 0.331, 0.047, '#d0bf9e')
  }
  pane(0, (hr ? h : head) / 2, 0.075, hr ? h : head, 0.183, 0.09, frame)
  for (const y of [hr ? 2.115 : head, h]) pane(0, y, w + 0.095, 0.067, 0.18, 0.13, frame)
  if (hr) {
    pane(0, 2.67, w, 0.056, 0.182, 0.09, frame)
    pane(0, 2.398, 1.72, 0.493, 0.122, 0.02, '#242829')
  }
  // Shallow wall returns make a shadow pocket beneath the projecting roof.
  const H = (hr ? 5.11 : 3.79) - o.base - floor
  for (const s of [-1, 1]) {
    pane(s * (W + 0.126), H / 2, 0.18, H, 0.125, 0.28, '#d4be9c')
    pane(s * (W + 0.05), H / 2, 0.055, H, 0.134, 0.25, '#836d55')
  }
  pane(0, (h + H) / 2, w + 0.12, Math.max(0.05, H - h), 0.164, 0.35, '#846b52')
}
