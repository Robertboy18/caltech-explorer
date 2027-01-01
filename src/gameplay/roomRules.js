// Shared trigger geometry, in the same coordinates as the rendered scenes.
export const cannonAngle = -0.18,
  cannonX = 197.708,
  cannonZ = 97.81
export const tipReach = 0.62,
  standOffset = 0.46,
  liftRange = 2.2,
  helperDelay = 60
export const beaverReach = 1.68,
  studentReach = 1.76
export const brewTime = 5200,
  returnTime = 3100
export function atRegister({ x, z }, fullMenu = true) {
  // The old server accepts only the smaller rectangle. Keep the cooler,
  // seats and the staff side of the counter out of both trigger areas.
  if (fullMenu) return x > 2.43 && x < 4.94 && z < -3.7 && z > -5.35
  return x > 2.78 && x < 4.51 && z < -3.7 && z > -5.14
}
export function atHandoff({ x, z }) {
  return x > -0.08 && x < 1.6 && z > 0.31 && z < 2.07
}
export const stageLip = (x) => -3 - 0.015 * x * x
