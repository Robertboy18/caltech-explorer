import { landing, lowerLimit, portals, doorZ } from './mooreSouthPlan'

const plaster = '#e6dbc4',
  cap = '#eee3c9',
  steel = '#424137'

export function mooreSteps(b) {
  for (const p of portals) {
    const { x, foot, n, w, low, side, half } = p
    const end = lowerLimit(p)
    const rise = (landing - low) / n
    const run = foot - end
    b.steps.flight(x, foot, 0, -1, run, w, true, { pave: false })
    for (let j = 0; j < n; j++) {
      const z = foot - (j + 0.5) * 0.3
      const y = low + (j + 1) * rise
      // A full web keeps the side of the stair closed on the falling grade.
      const depth = y - low + 0.16
      b.tread(x, y - depth / 2, z, w, depth, 0.3, j % 2 ? '#ad5a41' : '#b96448')
      b.box(x, y - 0.014, z + 0.155, w, 0.028, 0.024, '#cc8766')
    }
    // The side arch opens on the uphill walk. Extend the landing up to
    // this edge and only as far as the return on the opposite side.
    const width = 2 * half - 0.43
    const h = landing - low + 0.14
    b.tread(x + side * 0.215, landing - h / 2, (doorZ + end) / 2, width, h, end - doorZ, '#ceb7a0')
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 + 0.18)
      const top = landing + 0.17
      const d = run + 0.28
      const z = end + d / 2
      b.box(u, (top + low - 0.32) / 2, z, 0.36, top - low + 0.16, d, plaster)
      b.box(u, top - 0.04, z, 0.38, 0.08, d + 0.05, cap)
      b.steps.solids.box(u, z, 0.38, d + 0.05, 0, low - 0.23, top)
      // Shallow lights in the cheeks and narrow painted handrails.
      b.box(u, low + 0.245, foot + 0.289, 0.245, 0.15, 0.042, '#847968')
      for (const v of [-0.032, 0.032])
        b.box(u, low + 0.245 + v, foot + 0.314, 0.202, 0.027, 0.018, '#d8d3b0')
      const rail = x + s * (w / 2 - 0.065)
      const length = Math.hypot(run, landing - low)
      b.box(
        rail,
        (landing + low) / 2 + 0.883,
        (end + foot) / 2,
        0.047,
        0.047,
        length,
        steel,
        0,
        0,
        Math.atan2(landing - low, run),
      )
      for (const f of [0.1, 0.9]) {
        const y = low + (landing - low) * f
        const bottom = Math.min(y + 0.34, top - 0.105)
        const upper = y + 0.883
        b.box(rail, (bottom + upper) / 2, foot - f * run, 0.045, upper - bottom, 0.045, steel)
        b.box(rail + 0.058 * s, bottom, foot - f * run, 0.157, 0.041, 0.046, steel)
      }
    }
  }
}
