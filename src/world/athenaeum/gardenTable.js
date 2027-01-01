// Bistro sets on the Athenaeum's north dining patio, after the 2024 film.
// Colours follow the film. Dimensions are estimates that keep the whole set
// inside the 1.36 m collision circle.
const metal = '#222526',
  satin = '#3b4042'
const blue = '#4a6384',
  white = '#dfe1da'
const cushions = ['#3f5a4c', '#2f4c57', '#283a5c']
const emerald = '#1d4a38'
const tau = Math.PI * 2

// Across the back: half width, bow away from the table and arch of the rail.
const across = [-0.22, -0.11, 0, 0.11, 0.22]
const bow = (u) => 1.325 - 1.1 * u * u
const arch = (u) => 0.9 - 1.2 * u * u
const low = 0.56,
  lean = 0.015

// Everything is drawn in quads. A cylinder or a box per leg would cost more
// than the rest of the chair, and small boxes vanish beyond the close range.
// Sets west of the aisle pass scroll for open iron backs and green cushions.
export function gardenTable(b, x, z, y, index, scroll = false) {
  const turn = index * 0.47
  table(b, x, z, y, turn)
  for (let j = 0; j < 5; j++) {
    const a = turn + (j * tau) / 5,
      dx = Math.sin(a),
      dz = Math.cos(a)
    // Some chairs sit a few centimetres closer to the table.
    const slide = 0.015 * ((index * 3 + j * 2) % 4)
    const at = (u, v, r) => [x + (r - slide) * dx + u * dz, y + v, z + (r - slide) * dz - u * dx]
    const cushion = scroll ? emerald : cushions[(index + j) % cushions.length]
    chair(b, at, cushion, scroll ? scrolledBack : back)
  }
}

function table(b, x, z, y, turn) {
  const ring = (n, r, v) =>
    Array.from({ length: n }, (_, i) => {
      const a = turn + (i * tau) / n
      return [x + r * Math.sin(a), y + v, z + r * Math.cos(a)]
    })
  const band = (n, r, v, R, V, m) => {
    const p = ring(n, r, v),
      q = ring(n, R, V)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      b.quad(p[i], p[k], q[k], q[i], metal, m)
    }
  }
  const disc = (r, v, c) => {
    const p = ring(12, r, v)
    for (let i = 1; i < 11; i += 2) b.quad(p[0], p[i], p[i + 1], p[i + 2], c)
  }
  disc(0.68, 0.745, metal)
  band(12, 0.68, 0.71, 0.68, 0.745, 0.75)
  band(4, 0.045, 0.05, 0.045, 0.735, 1)
  band(6, 0.28, -0.01, 0.05, 0.075, 0.8)
  // The worn top is lighter than its rolled edge.
  b.fine(() => disc(0.635, 0.749, satin))
}

function chair(b, at, cushion, drawBack) {
  seat(b, at, cushion)
  // Two faces of an angle show from every side for a third of a box.
  const leg = (u, r, U, V, R, du, dr) => {
    b.quad(at(u, -0.01, r), at(u + du, -0.01, r), at(U + du, V, R), at(U, V, R), metal)
    b.quad(at(u, -0.01, r), at(u, -0.01, r + dr), at(U, V, R + dr), at(U, V, R), metal)
  }
  for (const s of [-1, 1]) {
    leg(s * 0.215, 0.86, s * 0.2, 0.44, 0.88, -s * 0.026, 0.026)
    leg(s * 0.205, 1.227, s * 0.22, arch(0.22), bow(0.22), -s * 0.026, -0.026)
  }
  drawBack(b, at)
}

function seat(b, at, c) {
  const plan = [
    [-0.225, 0.85],
    [-0.2, 1.225],
    [0.2, 1.225],
    [0.225, 0.85],
  ]
  const top = plan.map(([u, r]) => at(u, 0.47, r))
  b.quad(...top, c)
  b.fine(() => {
    const under = plan.map(([u, r]) => at(u, 0.41, r))
    for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4
      b.quad(under[i], under[k], top[k], top[i], c, 0.65)
    }
  })
}

function spans(draw) {
  for (let i = 1; i < across.length; i++) draw(across[i - 1], across[i], i)
}

function rail(b, at, u, U, out) {
  b.quad(
    at(u, arch(u) - 0.014, bow(u) + out),
    at(U, arch(U) - 0.014, bow(U) + out),
    at(U, arch(U) + 0.022, bow(U)),
    at(u, arch(u) + 0.022, bow(u)),
    metal,
  )
}

// An open iron back: the arched rail, a level stretcher and two scrolls that
// curl away from each other. The scrolls are too thin to draw at distance.
function scrolledBack(b, at) {
  const foot = 0.104,
    middle = 0.725,
    half = 0.008,
    steps = 11
  // Point on the same leaning curve as the woven back, by height.
  const on = (u, v) => at(u, v, bow(u) - lean * (1 - (v - low) / (arch(u) - low)))
  spans((u, U) => rail(b, at, u, U, 0.014))
  // The stretcher bends where the scrolls stand on it.
  const bends = [-0.22, -foot, foot, 0.22]
  for (let i = 1; i < bends.length; i++) {
    const u = bends[i - 1],
      U = bends[i]
    b.quad(on(u, low - 0.012), on(U, low - 0.012), on(U, low + 0.012), on(u, low + 0.012), metal)
  }
  b.fine(() => {
    for (const s of [-1, 1]) {
      // Eighth turns from the stretcher up the middle, tightening as they go.
      const edge = (i, side) => {
        const a = (i * tau) / 8,
          k = 1 - 0.8 * (i / steps) ** 2
        return on(
          s * (foot - (0.1 * k + side * half) * Math.sin(a)),
          middle - (0.16 * k + side * half) * Math.cos(a),
        )
      }
      for (let i = 0; i < steps; i++)
        b.quad(edge(i, s), edge(i, -s), edge(i + 1, -s), edge(i + 1, s), metal)
    }
  })
}

function back(b, at) {
  // Point on the curved back, t from its lower edge to the rail.
  const on = (u, t, out = 0) => at(u, low + t * (arch(u) - low), bow(u) - lean * (1 - t) + out)
  spans((u, U) => {
    b.quad(on(u, 0), on(U, 0), on(U, 1), on(u, 1), blue)
    rail(b, at, u, U, 0.014)
  })
  b.fine(() => {
    spans((u, U) => rail(b, at, U, u, -0.014))
    // Each white strand passes through the blue sheet between uprights, so
    // one strip makes the alternating weave on both the front and the rear.
    for (let k = 0; k < 4; k++) {
      const t = (k + 0.2) / 4,
        T = (k + 0.8) / 4
      const side = (i) => ((i + k) % 2 ? 0.009 : -0.009)
      spans((u, U, i) =>
        b.quad(
          on(u, t, side(i - 1)),
          on(U, t, side(i)),
          on(U, T, side(i)),
          on(u, T, side(i - 1)),
          white,
        ),
      )
    }
  })
}
