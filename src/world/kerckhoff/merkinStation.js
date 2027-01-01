// Three-part waste unit in front of the west tree planter near Merkin.
// The tour and survey constrain the position and height. Details are estimates.
const x = -152.05,
  z = 84.75,
  width = 1.9,
  depth = 0.72,
  bottom = 0.78,
  top = 2.09
const steel = '#222e36',
  face = '#4f575d',
  crown = '#36414a',
  dark = '#111819',
  satin = '#9aa0a2',
  pale = '#dddcd4',
  blue = '#3392ba',
  lime = '#87a64a'

// The fronts face south (+z). Cabinets run from west to east.
export function merkinStation(b) {
  const [west, middle, east] = [-152.68, x, -151.42]
  b.box(x, 0.884, 84.72, 1.82, 0.208, 0.62, dark)
  for (const u of [west, middle, east]) {
    b.box(u, 1.4925, 84.72, 0.62, 1.025, 0.65, steel)
    b.box(u, 1.4775, 85.0575, 0.56, 0.965, 0.025, face)
    b.box(u, 1.34, 85.085, 0.035, 0.19, 0.05, dark)
  }

  // Blue panel and the round opening at the west end.
  b.box(west, 1.72, 85.075, 0.48, 0.23, 0.02, blue)
  if (b.rail) b.rail(west, 1.72, 85.088, 0.076, 0.016, dark, Math.PI / 2, Math.PI / 2)
  else {
    b.box(west, 1.72, 85.088, 0.145, 0.087, 0.016, dark)
    for (const s of [-1, 1]) b.box(west, 1.72 + s * 0.058, 85.088, 0.087, 0.029, 0.016, dark)
  }

  // Dark hatch, satin slot and pale handle on the centre unit.
  b.box(middle, 1.72, 85.0775, 0.48, 0.23, 0.025, dark)
  b.box(middle, 1.75, 85.0925, 0.34, 0.045, 0.015, satin)
  b.box(middle, 1.65, 85.095, 0.2, 0.035, 0.02, pale)

  // Lime patch and dark flap on the east.
  b.box(east, 1.72, 85.075, 0.48, 0.23, 0.02, lime)
  b.box(east, 1.7, 85.09, 0.34, 0.12, 0.02, dark)

  // A flat cap, a low raised centre and a folded slope at each end.
  b.box(x, 2.02, z, width, 0.04, depth, crown)
  b.box(x, 2.0625, z, 1.5, 0.055, 0.66, crown)
  for (const s of [-1, 1])
    b.box(x + s * 0.8395, 2.0431, z, 0.205, 0.05, 0.68, crown, 0, -s * 0.2213)

  b.fine?.(() => {
    b.box(-151.107, 1.933, z, 0.01, 0.026, 0.104, pale)
    if (b.quad) symbols(b)
  })
  b.contacts?.box(x, z, width, depth, 0, bottom, top)
}

// Pale disposal and recycling symbols on the east return. Distilled from
// the moving side view at 22:46. No legible brand or collection rules.
function symbols(b) {
  const point = (u, v) => [-151.102, 1.545 + v, z - u]
  function stroke(x, y, u, v, w = 0.012) {
    const f = w / (2 * Math.hypot(u - x, v - y)),
      a = (y - v) * f,
      d = (u - x) * f
    b.quad(point(x - a, y - d), point(u - a, v - d), point(u + a, v + d), point(x + a, y + d), pale)
  }
  // Tapered bin with a lid and slots.
  stroke(-0.263, 0.071, -0.061, 0.071)
  stroke(-0.193, 0.099, -0.13, 0.099)
  for (const i of [-1, 1]) {
    stroke(-0.162 + i * 0.084, 0.07, -0.162 + i * 0.066, -0.102)
    stroke(-0.162 + i * 0.028, 0.036, -0.162 + i * 0.021, -0.073, 0.009)
  }
  stroke(-0.233, -0.101, -0.091, -0.101)
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3,
      a = Math.cos(angle),
      d = Math.sin(angle)
    const at = (u, v) => [0.139 + u * a - v * d, u * d + v * a]
    stroke(...at(-0.111, -0.062), ...at(0.086, -0.062), 0.018)
    stroke(...at(0.039, -0.023), ...at(0.086, -0.062), 0.017)
    stroke(...at(0.041, -0.1), ...at(0.086, -0.062), 0.017)
  }
}
