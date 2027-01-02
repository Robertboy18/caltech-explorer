// Rectify the two Facilities polygons to local metres. The Athletics site
// descends in four terraces. The club courts drain gently toward Hill Avenue.
export const spectatorBays = [[-35.43,260.76],[-35.58,335.48]]
const hardcourt = { apron: '#477760', paint: '#2766a1' }
// The Athletics playing surface and the fabric of its court shelters. Both
// take the plain cloth finish, free of paving joints and roof tile courses.
export const athleticsPaint = '#b26c87',
  shelterCloth = '#c4602f'
export const sites = [
  {
    x: 301.85,
    z: -1.3,
    w: 54.8,
    d: 38.2,
    cols: 3,
    rows: 1,
    ...hardcourt,
  },
  // Athletics: dusty pink courts on grey in the September 2024 walk. The
  // older drone footage shows the terracotta surface they replaced.
  {
    x: -33.6,
    z: 217.65,
    w: 37.1,
    d: 147.2,
    cols: 2,
    rows: 4,
    apron: '#a2a4a6',
    paint: athleticsPaint,
    shelters: true,
  },
]
export const courts = []
export const fences = []
for (const s of sites) {
  const w = s.w / s.cols,
    d = s.d / s.rows
  for (let j = 0; j < s.rows; j++) {
    const z = s.z + d * (j + 0.5)
    for (let i = 0; i < s.cols; i++) {
      const x = s.x + w * (i + 0.5)
      courts.push({ x, z, w, d, site: s })
    }
    for (const x of [s.x, s.x + s.w]) {
      for (const dir of [-1, 1])
        fences.push([x, z + dir * 1.12, x, z + (dir * d) / 2, 3.25])
    }
  }
  for (let j = 0; j <= s.rows; j++) {
    const z = s.z + d * j
    fences.push([s.x, z, s.x + s.w, z, 3.8])
  }
}

export function onCourt(x, z, pad = 0) {
  return sites.some(
    (s) =>
      x >= s.x - pad &&
      x <= s.x + s.w + pad &&
      z >= s.z - pad &&
      z <= s.z + s.d + pad,
  )
}

export function courtGround(x, z, h) {
  for (const s of sites) {
    const dist = Math.max(s.x - x, x - s.x - s.w, s.z - z, z - s.z - s.d)
    if (dist >= 6) continue
    const row = ((z - s.z) * s.rows) / s.d
    // Round the grade breaks at the back screens, outside the playing area.
    const grade =
      Math.floor(row) +
      Math.max(-0.5, Math.min(0, ((row % 1) - 0.05) * 10)) +
      Math.max(0, ((row % 1) - 0.95) * 10)
    const level =
      s.rows === 1
        ? -2.81 - (x - 329) * 0.009
        : -1.49 - 0.48 * Math.max(0, Math.min(3, grade))
    // End the apron at the Hill retaining wall, including its south return.
    const u = Math.max(Math.max(0, dist - 3) / 3,
      s.rows===1 ? Math.min(1,Math.max(0,(x-357)/2,(z-38)/2)) : 0)
    return level + (h - level) * u * u * (3 - 2 * u)
  }
  return h
}

export function tennisBarrier(x, z, alt = 0) {
  if (!onCourt(x, z, 1) || alt > 4) return false
  for (const s of sites) {
    const dx = ((x - s.x) * s.cols) / s.w,
      i = Math.round(dx)
    if (i <= 0 || i >= s.cols) continue
    const gap = Math.abs(x - s.x - (i * s.w) / s.cols)
    const dz = Math.abs(((z - s.z) % (s.d / s.rows)) - s.d / s.rows / 2)
    if (alt < 2.65 && gap < 0.24 && dz > 4.83) return true
    if (alt < 1.15 && gap < 0.78 && dz < 2.05) return true
  }
  if (
    alt < 1.15 &&
    courts.some((c) => Math.abs(x - c.x) < 6.63 && Math.abs(z - c.z) < 0.3)
  )
    return true
  return fences.some(
    ([a, b, c, d, h]) =>
      alt < h &&
      x >= Math.min(a, c) - 0.24 &&
      x <= Math.max(a, c) + 0.24 &&
      z >= Math.min(b, d) - 0.24 &&
      z <= Math.max(b, d) + 0.24,
  )
}

export function paintTennis(ctx, atlas) {
  for (const { x, z, w, d, site } of courts) {
    ctx.save()
    ctx.translate(x, z)
    ctx.fillStyle = site.apron
    ctx.fillRect(-w / 2, -d / 2, w, d)
    ctx.fillStyle = site.paint
    ctx.fillRect(-5.485, -11.885, 10.97, 23.77)
    ctx.strokeStyle = '#fffdf0'
    ctx.lineWidth = atlas ? 0.3 : 0.14
    ctx.strokeRect(-5.485, -11.885, 10.97, 23.77)
    ctx.strokeRect(-4.115, -11.885, 8.23, 23.77)
    ctx.strokeRect(-4.115, -6.4, 8.23, 12.8)
    ctx.fillStyle = '#fffdf0'
    ctx.fillRect(-ctx.lineWidth / 2, -6.4, ctx.lineWidth, 12.8)
    ctx.fillStyle = '#243d36'
    ctx.fillRect(-6.4, -0.1, 12.8, 0.2)
    ctx.restore()
  }
}
