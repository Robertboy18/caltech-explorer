// Match local footprint centers to the numbers printed on the 2026 directory.
// The long east wing of 120 consists of two mapped outlines.
export const catalina = [
  [100, -332, -153],
  [101, -354, -143],
  [102, -345, -119],
  [103, -353, -87],
  [104, -328, -78],
  [105, -321, -115],
  [106, -338, -98],
  [107, -330, -169],
  [108, -354, -180],
  [109, -319, -198],
  [110, -346, -203],
  [111, -337, -223],
  [112, -354, -234],
  [113, -329, -245],
  [114, -332, -263],
  [115, -357, -271],
  [116, -341, -283],
  [117, -349, -303],
  [118, -357, -327],
  [119, -331, -336],
  [120, -327, -314],
  [120, -324, -288],
]
export const rooms = [106, 111, 116]
export function catsNumber([l, t, r, d]) {
  if (l < -370 || l > -308 || d > -69 || t < -350) return
  const x = (l + r) / 2,
    z = (t + d) / 2
  return catalina.find(([, a, b]) => Math.hypot(x - a, z - b) < 1.7)?.[0]
}
export function cluster(n) {
  return n >= 114 ? 'North' : n >= 107 ? 'Central' : 'South'
}
export const houses = [11, 12, 13, 14, 15, 16, 17, 18]
export const homes = [...houses, 43, 44, 45, 46, 47, 48]

// Narrow wood-clad ends, inset glazing, paired balconies and flat roofs.
export function catsFacade(o, len, plane, box) {
  const common = rooms.includes(o.cat)
  const h = o.h,
    n = Math.max(1, Math.round(len / (common ? 3.1 : 4.24)))
  const w = len / n,
    wood = '#754634',
    slat = '#a46b49',
    metal = '#39453e'
  box(len / 2, h - 0.1, len + 0.28, 0.26, 0.12, 0.49, metal)
  box(len / 2, h + 0.14, len + 0.04, 0.3, 0, 0.19, '#986644')
  if (len < 1) return
  if (!common && len < 14) {
    plane(0.25, 0.2, len - 0.5, h - 0.3, 0.04, wood)
    for (let i = 0.42; i < len - 0.2; i += 0.29)
      plane(i, 0.22, 0.06, h - 0.4, 0.059, slat)
    for (let i = 0; i < 3; i++) {
      plane(len * 0.47, 0.47 + (i * h) / 3, 1.51, h / 3 - 0.6, 0.084, '#34302a')
      plane(
        len * 0.47 + 0.07,
        0.6 + (i * h) / 3,
        1.35,
        h / 3 - 0.89,
        0.1,
        '#415c6b',
      )
    }
    return
  }
  for (let j = 0; j < (common ? 1 : 3); j++) {
    const y = (j * h) / 3
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) * w
      plane(
        k * w + 0.19,
        y + 0.24,
        w - 0.38,
        common ? 3.12 : 2.92,
        0.039,
        '#513524',
      )
      for (const s of [-1, 1])
        plane(
          u + w * 0.32 * (s - 1) + 0.044,
          y + 0.63,
          w * 0.32 - 0.09,
          2.14,
          0.075,
          (j + k) % 2 ? '#42525c' : '#364543',
        )
      box(k * w + 0.06, y + 1.66, 0.17, 3.51, 0.27, 0.6, wood)
      if (common || j === 0) continue
      box(u, y + 0.1, w - 0.11, 0.21, 0.48, 1.18, '#c6b59e')
      box(u, y + 0.62, w - 0.17, 0.77, 1.03, 0.09, wood)
      for (let m = -3; m <= 3; m++)
        box(u + m * w * 0.123, y + 0.61, 0.065, 0.83, 1.1, 0.079, slat)
      box(u, y + 1.11, w - 0.09, 0.061, 1.09, 0.07, metal)
    }
  }
}
