// The short stone beds in the north garden, on either side of path
// 1174. Endpoints fit the paving and leave the turn east open.
export const lowBeds = [
  [295.66, 296.8, 65.72, 70.52],
  [299.2, 301.58, 65.71, 68.71],
  [299.74, 302.16, 59.87, 62.55],
]
const grade = -0.62
export function lowBorders(b) {
  for (const [l, r, t, d] of lowBeds) {
    const top = t < 60 ? -0.29 : grade
    const x = (l + r) / 2,
      z = (t + d) / 2,
      w = r - l,
      h = d - t
    b.box(x, (top - 1.66) / 2, z, w, 1.66 + top - 0.028, h, '#cbbeaa')
    b.box(x, top - 0.021, z, w + 0.016, 0.042, h + 0.016, '#e0d7c2')
    b.box(x, top - 0.014, z, w - 0.218, 0.048, h - 0.218, '#72624f')
    b.contacts.box(x, z, w, h, 0, -1.66, top)
  }
}
// Soft clipped hedge on the right, narrow agave bed on the left.
export function bedPlants(b) {
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      if (i > 0 && i < 3 && j > 0 && j < 3) continue
      b.steps.shrubs?.push([
        300.14 + i * 0.54,
        -0.29,
        60.3 + j * 0.6,
        0.38 + 0.04 * Math.cos(i + j * 53),
        0.63,
      ])
    }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5; j++)
      b.steps.shrubs?.push([
        299.56 + i * 0.54,
        grade,
        66.08 + j * 0.553,
        0.49 + 0.11 * Math.cos(i + j * 53),
        0.66,
      ])
}

export function terraceAgaves() {
  return [66.47, 67.69, 69.02, 69.93].map((z, i) => [
    296.21,
    grade,
    z,
    0.81 + 0.052 * Math.sin(i),
    0.9 + 0.12 * Math.cos(i),
  ])
}
