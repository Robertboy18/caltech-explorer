// Broad, Linde and Brown inscriptions, drawn as strokes in the merged wall
// batch so they need no texture or extra draw call.
export const ink = '#6f6a5e'

// Glyphs are one cap height tall. Each path is a list of [x, y] points. Near
// vertical and falling strokes are heavy, as in a roman face. A path may end
// with true or false to override that. `feet` places the serifs and `beaks`
// adds the arm ends, both only on lettering large enough to show them.
const stem = [[0, 0], [0, 1]]
const bowl = [[.74, .82], [.55, 1], [.27, 1], [.05, .78], [0, .5], [.05, .22], [.27, 0], [.55, 0], [.74, .18]]
const glyphs = {
  // Both legs and a high bar, so that a distant A does not turn into an N.
  A: { w: .78, paths: [[[0, 0], [.39, 1], true], [[.39, 1], [.78, 0]], [[.18, .36], [.6, .36], true]], feet: [[0, 0], [.78, 0]] },
  B: { w: .66, paths: [stem, [[0, 1], [.42, 1], [.57, .9], [.57, .65], [.4, .53], [0, .53]],
    [[.4, .53], [.62, .41], [.66, .2], [.57, .06], [.42, 0], [0, 0]]], feet: [[0, 0], [0, 1]] },
  C: { w: .74, paths: [bowl] },
  D: { w: .76, paths: [stem, [[0, 1], [.42, 1], [.68, .8], [.76, .5], [.68, .2], [.42, 0], [0, 0]]], feet: [[0, 0], [0, 1]] },
  E: { w: .6, paths: [stem, [[0, 1], [.57, 1]], [[0, .52], [.42, .52]], [[0, 0], [.59, 0]]], feet: [[0, 0], [0, 1]],
    beaks: [[[.57, 1], [.59, .82]], [[.59, 0], [.62, .2]]] },
  F: { w: .56, paths: [stem, [[0, 1], [.54, 1]], [[0, .52], [.4, .52]]], feet: [[0, 0], [0, 1]],
    beaks: [[[.54, 1], [.56, .82]]] },
  G: { w: .76, paths: [bowl, [[.74, .18], [.74, .45], [.5, .45]]] },
  H: { w: .74, paths: [stem, [[.74, 0], [.74, 1]], [[0, .52], [.74, .52]]], feet: [[0, 0], [0, 1], [.74, 0], [.74, 1]] },
  I: { w: .12, paths: [[[.06, 0], [.06, 1]]], feet: [[.06, 0], [.06, 1]] },
  K: { w: .7, paths: [stem, [[0, .388], [.69, 1]], [[.24, .59], [.7, 0], true]] },
  L: { w: .56, paths: [stem, [[0, 0], [.54, 0]]], feet: [[0, 0], [0, 1]], beaks: [[[.54, 0], [.56, .2]]] },
  M: { w: .9, paths: [[[0, 0], [0, 1], [.45, .12], [.9, 1], [.9, 0]]] },
  N: { w: .76, paths: [[[0, 0], [0, 1], false], [[0, 1], [.76, 0], true], [[.76, 0], [.76, 1], false]], feet: [[0, 0], [0, 1], [.76, 1]] },
  O: { w: .82, paths: [[[.27, 0], [.55, 0], [.77, .22], [.82, .5], [.77, .78], [.55, 1], [.27, 1],
    [.05, .78], [0, .5], [.05, .22], [.27, 0]]] },
  P: { w: .66, paths: [stem, [[0, 1], [.42, 1], [.61, .91], [.65, .74], [.6, .59], [.42, .5], [0, .5]]], feet: [[0, 0], [0, 1]] },
  R: { w: .72, paths: [stem, [[0, 1], [.42, 1], [.58, .9], [.6, .65], [.42, .5], [0, .5]], [[.3, .5], [.72, 0], true]], feet: [[0, 0], [0, 1], [.72, 0]] },
  S: { w: .54, paths: [[[.52, .84], [.38, 1], [.17, 1], [.03, .86], [.05, .66]], [[.05, .66], [.49, .38], true],
    [[.49, .38], [.54, .18], [.39, 0], [.16, 0], [0, .16]]] },
  T: { w: .66, paths: [[[0, 1], [.66, 1]], [[.33, 0], [.33, 1]]], feet: [[.33, 0]],
    beaks: [[[0, .82], [.01, 1]], [[.65, 1], [.66, .82]]] },
  U: { w: .72, paths: [[[0, 1], [0, .33], [.045, .14], [.2, 0], [.52, 0], [.675, .14], [.72, .33], [.72, 1]]] },
  V: { w: .72, paths: [[[0, 1], [.36, 0], [.72, 1]]] },
  W: { w: .98, paths: [[[0, 1], [.22, 0], [.49, .86], [.76, 0], [.98, 1]]] },
  X: { w: .72, paths: [[[0, 1], [.72, 0]], [[0, 0], [.72, 1]]] },
  Y: { w: .72, paths: [[[0, 1], [.36, .5]], [[.72, 1], [.36, .5], false], [[.36, .5], [.36, 0]]], feet: [[0, 1], [.72, 1], [.36, 0]] },
  ' ': { w: .5, paths: [] },
}

// Letter `text` from wall coordinate `left` across `width`, spacing the
// glyphs to fill it. `fill` receives four [u, v] corners, anticlockwise.
// Small lettering, without serifs, is condensed and drawn with lighter strokes
// so that neighbouring letters stay apart.
export function engrave(fill, text, left, width, base, cap, serifs = false, widthRatio = .82) {
  const letters = [...text].map((c) => glyphs[c])
  const wide = serifs ? cap : cap * widthRatio
  const gap = (width - letters.reduce((sum, g) => sum + g.w * wide, 0)) / (letters.length - 1)
  function stroke(u, v, U, V, heavy) {
    const length = Math.hypot(U - u, V - v)
    // Thin strokes vanish first at a distance.
    const half = cap * (serifs ? heavy ? .07 : .047 : heavy ? .07 : .05)
    const x = (U - u) / length, y = (V - v) / length
    // Run each stroke half a line width past its ends to close the joints.
    const e = cap * .03
    const a = [u - x * e, v - y * e], b = [U + x * e, V + y * e]
    fill([
      [a[0] + y * half, a[1] - x * half], [b[0] + y * half, b[1] - x * half],
      [b[0] - y * half, b[1] + x * half], [a[0] - y * half, a[1] + x * half],
    ])
  }
  let at = left
  for (const glyph of letters) {
    for (const path of serifs ? [...glyph.paths, ...glyph.beaks ?? []] : glyph.paths) {
      const weight = typeof path.at(-1) === 'boolean' ? path.at(-1) : undefined
      const points = weight === undefined ? path : path.slice(0, -1)
      for (let i = 1; i < points.length; i++) {
        const [x, y] = points[i - 1], [X, Y] = points[i]
        const dx = X - x, dy = Y - y
        const heavy = weight ?? (Math.abs(dy) > 1.2 * Math.abs(dx) || (dx * dy < 0 && Math.abs(dy) > .6 * Math.abs(dx)))
        stroke(at + x * wide, base + y * cap, at + X * wide, base + Y * cap, heavy)
      }
    }
    if (serifs) for (const [x, y] of glyph.feet ?? [])
      stroke(at + (x - .1) * cap, base + y * cap, at + (x + .1) * cap, base + y * cap, false)
    at += glyph.w * wide + gap
  }
}
