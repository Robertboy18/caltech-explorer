import { MathUtils } from 'three'

const { lerp, clamp, smoothstep } = MathUtils

// Keep Moore Walk level on the north. The two southern approaches slope
// down to the lane, which follows the original raster between the kerbs.
export function mooreGrade(x, z, h) {
  if (x < 26 || z < -218) {
    const edge = Math.min(x - 1, 101 - x, z + 227, -193 - z)
    const level = smoothstep(edge, 0, 8)
    h = lerp(h, 3.08, level * (1 - smoothstep(x, 9, 26) * smoothstep(z, -222, -218)))
  }
  // Ease the lane into the walks at either end of the building.
  if (x > 92 && x < 106 && z > -225 && z < -203) {
    const mask =
      smoothstep(6 - Math.abs(x - 99.15), 0, 3) *
      smoothstep(z, -225, -218) *
      (1 - smoothstep(z, -207, -203))
    const rise = clamp((-206 - z) / 3, 0, 1) * 0.225 + clamp((-209 - z) / 9, 0, 1) * 0.2
    h = lerp(h, 2.3 + rise, mask)
  }
  if (x > 27 && x < 44 && z > -204 && z < -184) {
    const mask =
      smoothstep(x, 27, 32) *
      (1 - smoothstep(x, 40, 44)) *
      smoothstep(z, -204, -200) *
      (1 - smoothstep(z, -193, -184))
    h = lerp(h, 2.17 - 0.016 * (z + 204), mask)
  }
  // Blend across the foot of the hedge as well as along the diagonal;
  // otherwise the raster leaves a short transverse ridge through the path.
  if (x > 9 && x < 37 && z > -214 && z < -198) {
    const edge =
      smoothstep(z, -214, -210) *
      (1 - smoothstep(z, -203, -198)) *
      smoothstep(x, 9, 13) *
      (1 - smoothstep(x, 29, 37))
    h = lerp(h, 2.15 + 0.85 * (1 - smoothstep(x, 13, 27)), edge)
  }
  // The diagonal walk from the west parking area meets the path to the south.
  if (x > 8 && x < 33 && z > -232 && z < -188) {
    const line = -216.47 + (x - 13.7) * 0.9612
    const strip =
      smoothstep(8 - Math.abs(z - line), 0, 4) * smoothstep(x, 8, 13) * (1 - smoothstep(x, 27, 33))
    h = lerp(h, 2.1 + 0.68 * (1 - smoothstep(x, 16.5, 28.8)), strip)
    const bend =
      smoothstep(x, 20, 26) *
      (1 - smoothstep(x, 30, 33)) *
      smoothstep(z, -209, -202) *
      (1 - smoothstep(z, -195, -188))
    h = lerp(h, 2.1 - 0.013 * (z + 202), bend)
  }
  if (x > 30 && x < 82 && z > -214.8 && z < -207) {
    const w =
      smoothstep(x, 30, 37) *
      (1 - smoothstep(x, 76, 82)) *
      smoothstep(z, -214.8, -213) *
      (1 - smoothstep(z, -210, -207))
    const foot = 2.29 - 0.535 * clamp((x - 40.6) / (71.2 - 40.6), 0, 1)
    h = lerp(h, foot, w)
  }
  return h
}
