// The mechanism from Throop now hangs above the northeast bay of Kellogg.
// Estimate the face and trim from Caltech Magazine's photograph. North faces
// decreasing Z, so a viewer at the pond sees east on the left.
export const kelloggClock = [22.47, 9.04, 127.536]

// The digits sit upright in both photos. Use narrow strokes in the existing
// masonry batch so there is no floating label or texture dependency.
export function clockNumerals(quad, point, radius) {
  const numbers = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const word = numbers[i]
    const px = Math.sin(a) * radius
    const py = Math.cos(a) * radius
    const width = (c) => (c === 'I' ? 0.065 : 0.153)
    let u = -Array.from(word).reduce((w, c) => w + width(c), 0) / 2
    function line(x, y, X, Y, weight) {
      const d = Math.hypot(X - x, Y - y)
      const dx = (weight * (Y - y)) / d,
        dy = (weight * (x - X)) / d
      const vertex = (x, y) => point(px + x * radius, py + y * radius)
      quad(
        vertex(x + dx, y + dy),
        vertex(X + dx, Y + dy),
        vertex(X - dx, Y - dy),
        vertex(x - dx, y - dy),
        '#392e23',
      )
    }
    for (const c of word) {
      const w = width(c)
      const x = u + w / 2
      if (c === 'I') {
        line(x, -0.099, x, 0.099, 0.014)
        for (const h of [-0.104, 0.104]) line(x - 0.025, h, x + 0.025, h, 0.007)
      } else {
        for (const s of [-1, 1])
          line(x + s * 0.063, 0.108, x - (c === 'V' ? 0 : s * 0.063), -0.108, 0.013)
      }
      u += w
    }
  }
}

// In 1975 students mounted the clock on a new, chamfered face. The earlier
// installation had individual numerals directly on the plaster.
export function kelloggFace(b) {
  const [x, y, z] = kelloggClock
  const pt = (u, v, offset = 0) => [x - u, y + v, z - offset]
  const corners = [
    [-0.51, -0.88],
    [0.51, -0.88],
    [0.88, -0.51],
    [0.88, 0.51],
    [0.51, 0.88],
    [-0.51, 0.88],
    [-0.88, 0.51],
    [-0.88, -0.51],
  ]
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i],
      c = corners[(i + 1) % 8]
    b.quad(pt(...a), pt(...c), pt(0, 0), pt(0, 0), '#fff9e8')
    b.quad(pt(...a, -0.18), pt(...c, -0.18), pt(...c), pt(...a), '#b29f82')
  }
  clockNumerals(
    (...args) => b.quad(...args),
    (u, v) => pt(u, v, 0.013),
    0.733,
  )
  b.box(x, y, z - 0.048, 0.098, 0.098, 0.125, '#59432c')
}
