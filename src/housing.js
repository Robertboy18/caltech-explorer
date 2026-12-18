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
