// North entrance. Keep the street, the room and the low-cost patio aligned.
// Dimensions inferred from the two Pankow cafeteria views and survey returns.
// Heights in the doorway are relative to the café floor. The static street
// and the patio reflection also need the floor's rise above the paving.
export const marketDoor = {
  x: 130.2,
  z: 25.18,
  originZ: 30.93,
  rise: 0.031,
  reveal: 1.302,
  leaf: 0.945,
  threshold: 4.91,
  top: 2.827,
  head: 2.576,
  bar: 0.964,
  wall: 25.55,
  depth: 1.46,
  half: 1.55,
}

export function redSurround(box) {
  const { x, rise, top, head, wall, depth, half, reveal } = marketDoor
  const z = wall - depth / 2
  box(x, rise + (top + head) / 2, z, reveal * 2, top - head, depth, '#ef1823')
  for (const sign of [-1, 1])
    box(x + (sign * (half + reveal)) / 2, rise + top / 2, z, half - reveal, top, depth, '#ef1823')
  box(x, 0.01, wall - depth / 2, 2 * reveal, 0.06, depth, '#77746b')
}

// Build each face from one section. Keep the glass clear of the rails.
// Fixed sidelights have low sills. Only the two leaves have kick plates.
export function doorFrame(bar, pane) {
  const { leaf, reveal, head } = marketDoor
  const bottom = 0.25,
    rail = 2.41,
    span = leaf - 0.088 - 0.099
  bar(0, head - 0.038, 2 * reveal, 0.076)
  for (const s of [-1, 1]) {
    const center = (0.099 + span / 2) * s
    const lightWidth = reveal - leaf - 0.066
    const lightCenter = (leaf + lightWidth / 2) * s
    bar(0.051 * s, 1.25, 0.096, 2.5)
    bar((leaf - 0.044) * s, 1.25, 0.088, 2.5)
    bar((reveal - 0.033) * s, 1.25, 0.066, 2.5)
    bar(center, 0.128, span, 0.244)
    bar(center, (rail + 2.5) / 2, span, 2.5 - rail)
    bar(lightCenter, 0.031, lightWidth, 0.062)
    pane(center, (bottom + rail) / 2, span, rail - bottom)
    pane(lightCenter, 1.281, lightWidth, 2.438)
  }
}

// The courtyard doors have their own brushed frame. Coordinates are relative
// to the centre of the pair, measured along the outside wall from south to north.
export const patioGlass = { x: 133.57, z: 51.34, halfLeaf: .514, pull: .157, pane: .009 }
export function patioRails(draw) {
  for (const s of [-1, 1]) {
    const u = s * patioGlass.halfLeaf
    for (const i of [-1, 1]) draw(u + i * .481, 1.312, .064, 2.62)
    for (const y of [.12, 1.066, 2.594]) draw(u, y, .905, y === 1.066 ? .064 : .102)
  }
}

// Physical edges of the four screened panes, measured from the red portal.
export const counterWindows = [1.55, 3.06, 4.61, 6.16, 7.71]
