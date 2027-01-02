import { IcosahedronGeometry } from 'three'

const facet = new IcosahedronGeometry(1, 0)
const { sin, cos, PI } = Math
const clay = '#d9c3a1',
  light = '#f3e5cb',
  shadow = '#c7af8f',
  fold = '#bca282'

// Calder's six spandrels remained in left-to-right order when the cast
// stone was moved to the bridge. Approximate the profiles in arch radii
// so a single relief can also sit above the original open entrance.
export function calderRelief(b, index, x, spring, z, radius, yaw) {
  const c = cos(yaw),
    s = sin(yaw)
  const at = (u, v, d = 0) => [
    x + radius * (u * c + d * s),
    spring + radius * v,
    z + radius * (d * c - u * s),
  ]
  const oval = (u, v, w, h, angle = 0, color = clay, d = 0.123, thick = 0.064) =>
    b.shape(facet, ...at(u, v, d), radius * w, radius * h, radius * thick, color, yaw, angle)
  const line = (u, v, U, V, w, color = light, d = 0.154) => {
    const angle = Math.atan2(V - v, U - u)
    // Even the thin lyre strings meet the stone at .079. Allow for the
    // faceted profile, whose furthest vertex is only .851 of its radius.
    const depth = (d + 0.851 * w - 0.057) / 2
    oval(
      (u + U) / 2,
      (v + V) / 2,
      Math.hypot(U - u, V - v) * 0.596,
      w,
      angle,
      color,
      0.057 + depth,
      depth / 0.851,
    )
  }
  const stone = (u, v, w, h, d, color) =>
    b.box(...at(u, v, d / 2), w * radius, h * radius, d * radius, color, yaw)
  // A darker reveal behind the figures, with a strip of stone separating
  // the carved surface from the round head of the opening.
  const rim = (i, r) => at(-cos((i * PI) / 24) * r, sin((i * PI) / 24) * r, 0.079)
  for (let i = 0; i < 24; i++) {
    const a = rim(i, 1.107),
      q = rim(i + 1, 1.107)
    b.quad(
      a,
      q,
      at(-cos(((i + 1) * PI) / 24) * 1.107, 1.46, 0.079),
      at(-cos((i * PI) / 24) * 1.107, 1.46, 0.079),
      shadow,
      0.78,
    )
    b.quad(rim(i, 1.052), rim(i + 1, 1.052), q, a, light)
  }
  for (const sign of [-1, 1]) {
    // The paired figures sit on the curved haunches. The silhouette,
    // bent arms and drapery carry the pose at walking distance.
    const id = index * 2 + (sign > 0 ? 1 : 0)
    const lean = [0.235, 0.27, -0.17, -0.24, 0.51, -0.16][id]
    const hip = 0.907,
      shoulder = hip - 0.263 * lean
    const neck = shoulder - 0.111 * lean
    for (let j = 0; j < 4; j++) {
      const u = 0.423 + 0.184 * j
      oval(sign * u, 1.426, 0.109, 0.03, 0.15 * sign, light, 0.1, 0.026)
      oval(sign * u, 1.397, 0.077, 0.024, -0.21 * sign, clay, 0.097, 0.018)
    }
    stone(sign * 1.143, 0.74, 0.063, 1.48, 0.116, clay)
    for (let j = 0; j < 4; j++)
      oval(sign * 1.143, 0.225 + 0.312 * j, 0.035, 0.078, 0, light, 0.118, 0.034)
    oval(sign * hip, 0.802, 0.148, 0.117, 0.42 * sign, fold)
    oval((sign * (hip + shoulder)) / 2, 1.021, 0.121, 0.244, sign * lean, clay)
    line(sign * (shoulder + 0.063), 1.147, sign * hip, 0.834, 0.048, light)
    line(sign * shoulder, 1.082, sign * neck, 1.256, 0.056)
    oval(sign * neck, 1.289, 0.082, 0.108, -sign * 0.19, light, 0.142)
    oval(sign * (neck - 0.079), 1.282, 0.026, 0.022, 0.12, light, 0.165, 0.02)
    oval(sign * (neck + 0.026), 1.366, 0.085, 0.051, 0.41 * sign, fold, 0.144)
    for (let j = 0; j < 4; j++)
      oval(sign * (neck + 0.071), 1.346 - j * 0.037, 0.041, 0.039, j, clay, 0.133, 0.035)
    const knee = 0.638 + 0.057 * (id % 3)
    line(sign * hip, 0.801, sign * knee, 0.93, 0.08, light)
    line(sign * knee, 0.93, sign * 1.01, 0.54, 0.057, clay)
    for (let j = 0; j < 3; j++)
      line(sign * (knee + 0.06 * j), 0.92, sign * 1.048, 0.41 + j * 0.102, 0.024, light, 0.178)
    // Nature and Art face the lyre. Energy strains under the lintel,
    // Science holds up a torch. Imagination's wing faces the pier.
    const [elbowY, handX, handY] = [
      [1.107, 0.519, 1.316],
      [1.088, 0.341, 1.184],
      [1.241, 0.709, 1.393],
      [1.19, 0.445, 1.289],
      [1.028, 0.377, 1.31],
      [1.196, 0.462, 1.063],
    ][id]
    line(sign * shoulder, 1.145, sign * 0.695, elbowY, 0.057, clay)
    line(sign * 0.695, elbowY, sign * handX, handY, 0.044)
    oval(sign * handX, handY, 0.035, 0.055, -0.41 * sign, light, 0.168, 0.033)
    if (id === 4)
      for (let j = 0; j < 5; j++)
        line(-0.783, 1.19, -1.048 + 0.012 * j, 1.424 - j * 0.099, 0.039, light, 0.129)
    if (id === 0 || id === 3) line(sign * 0.53, 1.265, sign * 0.38, 1.366, 0.017, clay, 0.175)
    if (id === 1 || id === 5) {
      for (let j = 0; j < 3; j++)
        line(0.295 + j * 0.048, 1.32, 0.35 + j * 0.048, 1.059, 0.021, clay, 0.146)
    }
  }
  if (index === 1) {
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      line(
        0.144 * sin(a),
        1.278 + 0.144 * cos(a),
        0.188 * sin(a),
        1.278 + 0.188 * cos(a),
        0.015,
        light,
        0.169,
      )
    }
    for (const u of [-0.39, -0.17, 0, 0.17, 0.39]) line(0, 1.345, u, 1.646, 0.037, light, 0.177)
    oval(0, 1.28, 0.151, 0.151, 0, light, 0.181, 0.082)
  } else if (index === 0) {
    for (let i = -2; i <= 2; i++) line(i * 0.045, 1.12, i * 0.068, 1.46, 0.012, light, 0.135)
    for (const side of [-1, 1]) line(side * 0.16, 1.11, side * 0.243, 1.447, 0.026)
    line(-0.21, 1.435, 0.21, 1.435, 0.031)
  } else {
    for (const side of [-1, 1]) {
      line(0, 1.096, side * 0.177, 1.283, 0.029)
      line(side * 0.177, 1.283, 0, 1.477, 0.029)
    }
    oval(0, 1.285, 0.127, 0.175, 0, light, 0.128, 0.047)
  }
}
