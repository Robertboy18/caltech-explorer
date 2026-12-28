// Fire water post indicator valve in the southeast part of bed 63
// (#050, B34 at 834.1 s). Sizes are estimates from that view.
const X = 121.47,
  Z = 98.44,
  height = 1.06,
  radius = 0.06,
  red = '#9b3b31',
  iron = '#35373a',
  pale = '#d8d4c6',
  black = '#202224'

/**
 * @param {{ box: Function, cyl: Function, contacts?: { circle: Function } }} b
 * @param {(x: number, z: number) => number} ground
 */
export function firestoneValve(b, ground) {
  const base = ground(X, Z)
  // The post starts just below grade so no gap shows on uneven soil.
  b.cyl(X, base + 0.43, Z, radius, 0.9, red)
  // Indicator box, with its small plaque and lettering mark facing +z.
  b.box(X, base + 0.95, Z, 0.14, 0.14, 0.13, red)
  b.box(X, base + 0.95, Z + 0.068, 0.085, 0.065, 0.006, pale)
  b.box(X, base + 0.95, Z + 0.073, 0.06, 0.028, 0.004, black)
  // Operating wrench resting across the top.
  b.box(X, base + height - 0.02, Z, 0.24, 0.04, 0.035, iron)
  b.contacts?.circle(X, Z, 0.07, base - 0.02, base + height)
}
