// South lane, from the two driveway returns in the walking tour. Crown
// bounds and trunk candidates come from LA-B23. Exact lean, ages and the
// placement of the posts along the Facilities curb are approximate.
const trunks = [
  [28.3, -211.5, 21.47, 0.02, 0.19, 0.398],
  [35.8, -211.55, 23.15, 0.036, 0.157, 0.39],
  [53.8, -210.7, 21.96, 0.022, 0.189, 0.343],
  [56.7, -211.1, 22.27, -0.048, 0.158, 0.38],
  [64.4, -210.85, 21.8, 0.027, 0.151, 0.34],
  [68.7, -211.2, 22.32, -0.039, 0.127, 0.358],
]
export function plantMooreLane(trees, shade) {
  for (const [x, z, h, lean, pitch, spread] of trunks) {
    if (trees.some(([a, b, , height]) => height > 5 && (a - x) ** 2 + (b - z) ** 2 < 1.69)) continue
    trees.push([x, z, 3, h, lean, pitch, false, spread])
    shade(x - 0.6 * lean * h, z + 0.6 * pitch * h, spread * h * 0.67, '#322d1d94', '#322b1c3c')
  }
}

// Retain the existing trunk bends and contacts. The low branches stay
// clear of the lane, with broader, higher foliage than the garden trees.
export function laneCanopy(x, z) {
  if (z < -212 || z > -210 || !trunks.some(([u, v]) => u === x && v === z)) return
  return {
    height: 0.63,
    offset: 0.305 + 0.012 * Math.sin(x * 3),
    width: 1.31 + 0.12 * Math.cos(x * 2),
  }
}

export function laneSurface(ctx, atlas, data) {
  const road = data?.surfaces?.find(
    ([kind, ring]) => kind === 'Driveway' && ring[0][0] === 123.78 && ring[0][1] === -202.43,
  )
  if (!road) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(23.25, -210.34, 75.91, 20.21)
  ctx.clip()
  ctx.beginPath()
  for (const [x, z] of road[1]) ctx.lineTo(x, z)
  ctx.closePath()
  ctx.fillStyle = atlas ? '#a4998d' : '#747477'
  ctx.fill()
  ctx.restore()
}

export const laneSign = [42.58, -202.53]
const poles = [
  [49.9, -201.89],
  [66.8, -201.84],
]
const posts = [
  [42.45, -201.6],
  [41.76, -200.69],
  [42.53, -202.13],
]
export function laneObstacles(solids, g) {
  for (const [x, z] of posts) solids.circle(x, z, 0.097, g(x, z) - 0.05, g(x, z) + 1.04)
  for (const [x, z] of poles) solids.circle(x, z, 0.083, g(x, z) - 0.06, g(x, z) + 3.98)
  const [x, z] = laneSign
  solids.circle(x, z, 0.051, g(x, z) - 0.05, g(x, z) + 2.25)
}
export function laneFixtures(b, g) {
  const brown = '#423431'
  for (const [i, [x, z]] of posts.entries()) {
    const y = g(x, z)
    b.cyl(x, y + 0.465, z, 0.089, 1.01, brown)
    if (i === 2) {
      b.cyl(x, y + 0.935, z, 0.086, 0.14, '#fffae3')
      b.cyl(x, y + 1.031, z, 0.106, 0.055, brown)
    } else for (const v of [0.735, 0.857]) b.cyl(x, y + v, z, 0.095, 0.04, '#d8d5c9')
  }
  const [x, z] = laneSign
  b.box(x, g(x, z) + 1.078, z, 0.043, 2.235, 0.045, '#8a8c86', -0.39)
  for (const [u, v] of poles) {
    const y = g(u, v)
    b.cyl(u, y + 0.11, v, 0.135, 0.3, brown)
    b.cyl(u, y + 1.85, v, 0.067, 3.7, brown)
    b.cyl(u, y + 3.62, v, 0.206, 0.29, '#fff3d4')
    b.cyl(u, y + 3.87, v, 0.341, 0.29, brown)
  }
  // Short segments meet the slope, including the dip near the last bed.
  const start = 42.54,
    run = (74.28 - start) / 20
  for (let i = 0; i < 20; i++) {
    const u = start + i * run,
      v = -202.8 + 0.004 * (u - start)
    const a = g(u, v),
      d = g(u + run, v + 0.004 * run)
    b.box(
      u + run / 2,
      (a + d) / 2 + 0.04,
      v,
      0.009 + Math.hypot(run, d - a),
      0.208,
      0.163,
      '#a54439',
      -0.004,
      Math.atan2(d - a, run),
    )
  }
}
