import { spray } from './waterForms'

// Caltech's Beckman Mall photo shows a pair of dark rails and quatrefoil
// sconces. The apron and four fountain basins follow the aerial outline.
// The survey gives elevations, not exact rail or curb dimensions.
const x = -22,
  z = -165.6
export const deck = 3.63
const columns = Array.from({ length: 24 }, (_, i) => {
  const t = ((i + 0.5) * Math.PI) / 12
  return [x + 21.55 * Math.sin(t), z + 21.55 * Math.cos(t)]
})
const pads = [-1, 1].flatMap((a) =>
  [-1, 1].map((b) => [x + 20 * a, z + 19.35 * b]),
)
export function inFountain(u, v, pad = 0) {
  return pads.some(([a, b]) => (u - a) ** 2 + (v - b) ** 2 < (3.56 + pad) ** 2)
}
export function auditoriumGrade(u, v, h) {
  if (Math.abs(u - x) > 32 || Math.abs(v - z) > 33) return h
  const r = Math.hypot(u - x, v - z)
  const weight = Math.min(1, Math.max(0, (27 - r) / 3))
  let level = h + (deck - 0.025 - h) * weight
  if (v > -144 && v <= -133 && Math.abs(u - x) < 6)
    level +=
      (deck - 0.025 - level) *
      Math.min(1, (6 - Math.abs(u - x)) / 2, (v + 144) / 2, (-133 - v) / 2)
  return level
}
export function auditoriumBarrier(u, v, height, pad) {
  if (Math.abs(u - x) > 32 || Math.abs(v - z) > 38) return false
  if (
    height < 1.04 &&
    v >= -134 - pad &&
    v <= -129.85 + pad &&
    Math.abs(Math.abs(u - x) - 4.85) < 0.05 + pad
  )
    return true
  if (height < 0.58 && inFountain(u, v, pad))
    return true
  return (
    height < 11.6 &&
    columns.some(([a, b]) => (u - a) ** 2 + (v - b) ** 2 < (0.27 + pad) ** 2)
  )
}
export function auditoriumApron(scene, b, ground) {
  for (const [a, c] of pads) {
    b.cyl(a, deck - 0.28, c, 2.96, 1.17, '#55514a')
    b.cyl(a, deck + 0.35, c, 3.56, 0.14, '#fcf7e9')
    const level = deck + .45
    b.cyl(a, level - .023, c, 2.94, .046, '#85b7b5')
    // White lip around the shallow water and a recessed dark base.
    const rim = (i, r, y = level + .043) => [
      a + r * Math.sin(i * Math.PI / 12), y, c + r * Math.cos(i * Math.PI / 12),
    ]
    const white = '#fcf7e9'
    for (let i = 0; i < 24; i++) {
      const j = i + 1
      b.quad(rim(i,3.56), rim(j,3.56), rim(j,2.91), rim(i,2.91), white)
      b.quad(rim(i,3.56), rim(i,3.56,level-.03), rim(j,3.56,level-.03), rim(j,3.56), white)
      b.quad(rim(i,2.91), rim(j,2.91), rim(j,2.91,level-.03), rim(i,2.91,level-.03), white)
    }
    spray(scene, level, a, c, .92, true)
  }
  for (const s of [-1, 1]) {
    const u = x + s * 4.85,
      iron = '#272827'
    const start = -134,
      end = -129.85
    const high = ground(u, start) + 0.97,
      low = ground(u, end) + 0.97
    for (let i = 0; i <= 3; i++) {
      const v = start + ((end - start) * i) / 3
      const top = high + ((low - high) * i) / 3
      b.cyl(u, top - 0.57, v, 0.039, 1.15, iron)
    }
    for (const offset of [0, 0.43])
      b.box(
        u,
        (high + low) / 2 - offset,
        (start + end) / 2,
        0.083,
        0.081,
        Math.hypot(high - low, end - start) + 0.08,
        iron,
        0,
        0,
        Math.atan2(high - low, end - start),
      )
  }
}
