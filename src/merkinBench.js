// Kerckhoff entrance bench from the public tour: warm timber slats on two
// slender dark supports, reclined back, no arms. Dimensions are estimates.
const length = 2,
  height = 0.46,
  depth = 0.5,
  lean = 0.2
const timber = '#97552e',
  slat = '#a3653a',
  iron = '#2f3233'

// The sitter faces south (+z), so the back is on the north side.
export function merkinBench(b, ground, x, z) {
  const top = ground(x, z) + height
  const backZ = (h) => z - 0.235 - h * Math.tan(lean)
  for (const s of [-1, 1]) {
    const u = x + s * 0.72,
      v = z - 0.03,
      w = 0.06,
      d = 0.08
    // Reach the lowest corner of the foot, so no edge floats on a slope.
    const foot =
      Math.min(
        ...[-1, 1].flatMap((i) => [-1, 1].map((j) => ground(u + (i * w) / 2, v + (j * d) / 2))),
      ) - 0.03
    const head = top - 0.07
    b.box(u, (foot + head) / 2, v, w, head - foot, d, iron)
    b.box(u, top - 0.06, z - 0.045, 0.06, 0.05, 0.49, iron)
    b.box(u, top + 0.21, backZ(0.21) - 0.038, 0.05, 0.6, 0.045, iron, 0, 0, -lean)
  }
  for (let k = 0; k < 5; k++)
    b.box(x, top - 0.0175, z - 0.18 + k * 0.095, length, 0.035, 0.075, slat)
  for (let k = 0; k < 4; k++) {
    const h = 0.15 + k * 0.115
    b.box(x, top + h, backZ(h), length, 0.085, 0.03, timber, 0, 0, -lean)
  }
  // The reclined back projects beyond the seat. Block passage between
  // the slats and prevent a reach through them from the hedge.
  b.contacts?.box(x, backZ(0.27), length, 0.15, 0, top, top + 0.55)
  b.bench(x, z, top, length, depth, 0)
}
