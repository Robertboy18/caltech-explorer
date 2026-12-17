import { hedge } from './walkDetails'

// Mapped Holliston setbacks. The lobby return and brick relief are estimated
// from the two November 2026 views. The laboratory rear is opaque.
export function quantumLab(b, g) {
  const y = g(248.52, -343)
  const stone = '#e5d6bf',
    joint = '#bcae98',
    steel = '#292b2c'
  const box = (x, v, z, ...args) => b.box(x, y + v, z, ...args)
  function mass(x0, x1, z0, z1, h, base = -2) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2
    box(x, (h + base) / 2, z, x1 - x0, h - base, z1 - z0, stone)
    box(x, h, z, x1 - x0 + 0.08, 0.095, z1 - z0 + 0.08, joint)
  }
  mass(244.4, 290.11, -360.11, -345.18, 11.32)
  mass(251.56, 290.15, -345.18, -337.22, 9.35)
  mass(275.36, 290.23, -337.22, -330.91, 9.32)
  for (const h of [2.83, 5.66, 8.49]) {
    box(244.39, h, -352.65, 0.033, 0.03, 14.93, joint)
    box(267.25, h, -360.12, 45.72, 0.03, 0.03, joint)
    box(290.24, h, -334.06, 0.03, 0.03, 6.31, joint)
  }
  for (let i = 1; i <= 3; i++)
    box(244.39, 5.64, -360.11 + i * 3.73, 0.03, 11.32, 0.027, joint)
  // The projecting upper block has a staggered, undulating brick face.
  mass(248.44, 254.4, -344.29, -338.05, 11.92, 5.86)
  for (let j = 0; j < 46; j++) {
    for (let i = 0; i < 24; i++) {
      const u = i + (j % 2) * 0.5
      const wave = Math.cos(u * 0.86 + j * 0.32) + Math.cos(u * 0.86 - j * 0.36)
      const depth = 0.069 + 0.029 * wave
      box(
        248.44 - depth / 2,
        5.94 + j * 0.129,
        -344.16 + u * 0.255,
        depth,
        0.119,
        0.247,
        '#ebdeca',
      )
    }
  }
  const height = 5.84
  function curtain(x, z, width, count, angle) {
    const pane = (u, v, w, h, d, c) =>
      box(
        x + u * Math.sin(angle),
        v,
        z + u * Math.cos(angle),
        d,
        h,
        w,
        c,
        angle,
      )
    pane(0, height / 2, width, height, 0.105, '#415c6b')
    for (let i = 0; i <= count; i++)
      pane(width * (i / count - 0.5), height / 2, 0.077, height, 0.18, steel)
    for (const v of [0.08, 3.39, height]) pane(0, v, width, 0.079, 0.19, steel)
  }
  // Continuous glass around the southwest corner ends at the solid return.
  box(254.37, 1.9, -340.8, 11.56, 7.8, 7.16, stone)
  curtain(248.55, -340.765, 7.09, 6, 0)
  curtain(254.32, -337.18, 11.54, 10, Math.PI / 2)
  for (const z of [-344.26, -343.08, -341.9])
    box(248.41, 1.43, z, 0.15, 2.86, 0.079, steel)
  for (const z of [-343.19, -342.97])
    box(248.29, 1.21, z, 0.08, 0.59, 0.041, '#b5a58c')
  box(248.39, 2.87, -343.08, 0.16, 0.11, 2.44, steel)
  hedge(b, g, 249.38, -335.57, 17.9, 0, 2.16)
  hedge(b, g, 243.4, -358.7, 0, 11.16, 0.73)
}
