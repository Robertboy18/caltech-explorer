import { deck, eave, overhang, rim, roofSection, wingRing } from './catalinaPlan'

// B23 sections through all 19 housing outlines climb for about 2.6 m
// before dropping into the pale central roof seen in the 2024 aerial.
// The three single-storey common rooms have hips all the way to the top.
export function catalinaRoof(b, frame) {
  const { w, point, box } = frame
  const base = point(0, 0, 0)[1]
  const { length, depth, join, bays } = w
  const end = bays ? rim : Math.min(length, depth) / 2 + overhang
  const at = (d, h = roofSection(w, d)) => wingRing(w, d).map(([x, z]) => [x, base + h, z])
  function band(outer, inner, color, m = 0.8, close = false) {
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4
      if (!close && ((i === 3 && join === -1) || (i === 1 && join === 1))) continue
      b.quad(outer[i], outer[j], inner[j], inner[i], color, m)
    }
  }
  const edge = bays ? eave : 2.52
  const cap = bays ? '#725450' : '#af8270',
    lip = bays ? '#594441' : '#573c2d'
  const shingle = bays ? ['#694d47', '#75574b', '#6d5149'] : ['#ad8264', '#a47c62', '#aa7d5c']
  let ring = at(0)
  band(at(0, edge - 0.22), ring, lip, 0.71, true)
  band(at(0.03, edge - 0.24), at(0.03, edge - 0.194), '#332f2e', 1, true)
  // Keep a dark line below the fascia and a warm timber soffit above
  // each window. A single sheet faces down under the entire overhang.
  const soffit = at(0.027, edge - 0.207)
  b.quad(soffit[0], soffit[3], soffit[2], soffit[1], '#b38157')
  const courses = Math.ceil(end / 0.265)
  for (let j = 1; j <= courses; j++) {
    const next = at((end * j) / courses)
    band(ring, next, j === courses ? cap : shingle[(j - 1) % 3], 0.77)
    ring = next
  }
  if (!bays) return
  const inner = at(end, deck)
  band(ring, inner, '#82776e', 0.68)
  if (join) {
    // Close the exposed gables where 1028's front steps back. Each
    // half ends at its own hip and continues down to the common soffit.
    const i = join > 0 ? 1 : 0,
      j = 3 - i,
      outer = at(0),
      bottom = at(end, edge)
    b.quad(outer[i], ring[i], bottom[i], outer[i], lip)
    b.quad(outer[j], bottom[j], ring[j], outer[j], lip)
    b.quad(bottom[i], inner[i], inner[j], bottom[j], lip)
  }
  b.quad(...inner, '#c5c0b0', 0.91)
  // Vent rows are visible in the aerial. Locate them on the inner deck,
  // tangent to each wing. Housing's bay count sets their approximate pitch.
  const n = Math.max(2, Math.round(length / 7.8))
  for (let i = 0; i < n; i++) {
    const u = end + ((0.5 + i) * (length - 2 * end)) / n
    const v = -depth * 0.46
    box(u, deck + 0.121, v, 1.34, 0.26, 0.97, '#948f86')
    box(u, deck + 0.562, v, 1.188, 0.713, 0.875, '#a2a6a1')
    box(u, deck + 0.944, v, 0.78, 0.063, 0.712, '#484d4a')
    for (let k = -2; k <= 2; k++)
      box(u + k * 0.148, deck + 0.988, v, 0.033, 0.026, 0.734, '#989894')
  }
}
