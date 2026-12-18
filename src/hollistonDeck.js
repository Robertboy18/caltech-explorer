// USGS LA B23 (scene datum). A level deck on the west, one storey
// of fall toward the south in the east bay, and a gently tilted PV roof.
export const split = 268.53,
  divider = 0.23,
  westDeck = 8.88,
  coping = 1.235
export const panels = { left: 246.61, right: 275.21, north: -232.65, south: -159.95 }
export const tilt = 0.0315
export const solarTop = (x) => 12.7 + (x - 249) * tilt
export function eastDeck(z) {
  return westDeck - Math.min(2.96, Math.max(0, (z + 234) * 0.042))
}
export function garageHeight(x, z) {
  if (x >= panels.left && x <= panels.right && z >= panels.north && z <= panels.south)
    return solarTop(x)
  return (x <= split + divider / 2 ? westDeck : eastDeck(z)) + coping
}

// Include the projecting steel frame and the complete inclined sheet in
// the ray test. A diagonal can clip a single corner over the low east deck.
export const truss = {
  limits: [panels.left, -241.57, 286.06, -151.03],
  sections: [
    {
      l: panels.left,
      t: panels.north,
      r: panels.right,
      d: panels.south,
      bottom: 11.24,
      eave: solarTop(panels.left),
      peak: solarTop(panels.right),
      u: panels.right - panels.left,
      v: 0,
      east: true,
    },
  ],
}
