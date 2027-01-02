import { bench, table } from '../../interiors/roomFurniture'

const blond = '#ebc588',
  ply = '#e5b979',
  shade = '#2b2623',
  steelDark = '#3a3e43'

// Joinery and hardware around Lloyd's switched-off TV on +X, supplementing the
// four wall boxes in lloyd(). Sizes are estimates from footage. The footprint
// there already blocks the floor, so nothing here adds a blocker.
export function lloydCabinet(k) {
  // u runs from the wall into the room as a negative offset, v along z.
  const f = k.fixture(k.w, 0, 0)

  // A thick blond top and narrow end returns, with a shadow line under the top.
  f.box(-0.11, 2.2725, 0, 0.22, 0.085, 2.42, blond, 'wood')
  for (const v of [-1.18, 1.18]) f.box(-0.09, 1.55, v, 0.18, 1.36, 0.06, blond, 'wood')
  f.box(-0.0625, 2.219, 0, 0.005, 0.022, 2.3, shade)

  // The soundbar hangs on the backboard below the screen.
  f.rounded(-0.105, 0.97, 0, 0.09, 0.09, 1.24, steelDark, 'metal')
  f.box(-0.153, 0.97, 0, 0.006, 0.05, 1.16, '#1b1d20')

  // Blond shelf over the plywood cubbies.
  f.box(-0.18, 0.44, 0, 0.36, 0.04, 2.1, blond, 'wood')
  f.box(-0.29, 0.02, 0, 0.14, 0.04, 2.1, ply, 'wood')
  for (const v of [-1.03, -0.515, 0, 0.515, 1.03])
    f.box(-0.29, 0.23, v, 0.14, 0.38, 0.04, ply, 'wood')

  // Two consoles, each with a thin front slot.
  f.rounded(-0.2, 0.495, -0.62, 0.25, 0.07, 0.33, '#1c1d20')
  f.box(-0.328, 0.5, -0.62, 0.006, 0.008, 0.18, '#777c82')
  f.rounded(-0.2, 0.505, 0.62, 0.23, 0.09, 0.27, '#34363a')
  f.box(-0.318, 0.515, 0.62, 0.006, 0.008, 0.15, '#111214')

  // A blue and a red controller: body, two grips and two thumbsticks.
  for (const [v, tint] of [
    [-0.18, '#2f6fb5'],
    [0.18, '#b83a35'],
  ]) {
    f.rounded(-0.27, 0.481, v, 0.08, 0.042, 0.16, tint)
    for (const a of [-0.058, 0.058]) {
      f.rounded(-0.315, 0.478, v + a, 0.07, 0.034, 0.044, tint)
      f.drum(-0.265, 0.508, v + a * 0.6, 0.022, 0.012, 0.022, '#17181a')
    }
  }
}

// The last clear lounge view in the walk-through shows the yellow seat
// beside the dark sofa, a low table and a recessed wall. Spans are estimates.
export function lloydLounge(k) {
  const { w, h } = k
  const wall = k.fixture(w, 0, 0)
  // Join the light surround to the dark return beside the curtained glazing.
  const maple = '#efd19a',
    graphite = '#333739'
  wall.box(-0.018, 0.665, 0, 0.036, 0.41, 2.1, maple, 'wood')
  wall.box(-0.035, 1.16, -2.345, 0.07, 2.32, 2.27, maple, 'wood')
  wall.box(-0.045, 0.43, -1.13, 0.09, 0.86, 0.16, maple, 'wood')
  wall.box(-0.045, 0.43, 1.13, 0.09, 0.86, 0.16, maple, 'wood')
  wall.box(-0.145, 1.16, 1.31, 0.29, 2.32, 0.2, graphite)
  wall.box(-0.3, 1.16, -3.55, 0.6, 2.32, 0.14, graphite)
  wall.box(-0.3, 1.16, -3.465, 0.6, 2.32, 0.03, blond, 'wood')
  wall.solid(-0.3, -3.535, 0.6, 0.17, false)
  wall.solid(-0.145, 1.31, 0.29, 0.2, false)
  wall.box(-0.31, (h + 2.52) / 2, -1.1, 0.62, h - 2.52, 5.04, graphite)
  wall.box(-0.416, 2.42, -1.1, 0.432, 0.2, 5.04, '#3b3e40')
  for (const [v, span] of [
    [-2.46, 2.32],
    [1.36, 0.12],
  ])
    wall.box(-0.1, 2.42, v, 0.2, 0.2, span, graphite)
  for (const v of [-2.88, -2.82, -1.99]) wall.box(-0.076, 1.16, v, 0.012, 2.32, 0.012, '#996b40')
  wall.box(-0.082, 0.053, -2.365, 0.024, 0.106, 2.17, shade)
  // Red cylinder and dark cabinet at the end of the console.
  wall.box(-0.225, 0.48, -1.47, 0.31, 0.96, 0.425, '#211f20')
  wall.solid(-0.225, -1.47, 0.31, 0.425, true, 1.45)
  wall.drum(-0.223, 1.147, -1.47, 0.149, 0.374, 0.149, '#b3322c', 'metal')
  wall.drum(-0.223, 1.156, -1.47, 0.15, 0.15, 0.15, '#e6ddca')
  wall.drum(-0.223, 1.357, -1.47, 0.056, 0.048, 0.056, steelDark, 'metal')
  wall.box(-0.223, 1.395, -1.425, 0.048, 0.027, 0.138, shade)
  bench(k, 1.58, 0.58, 1.95, Math.PI / 2, '#484b50')
  bench(k, 1.62, -0.96, 1.02, Math.PI / 2, '#dfa82e', 1)
  table(k, 3.3, 0.25, 0.58, 1.3, 0.4, blond)
  for (const [v, tint] of [
    [0.12, '#334e51'],
    [0.67, '#222425'],
  ])
    wall.rounded(3.3 - w, 0.461, v, 0.143, 0.044, 0.076, tint)
}
