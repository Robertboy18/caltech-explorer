// The canopy and both V-shaped returns are visible below the roof in B23.
// 077's paving outline follows a narrower fold, 3 m west of the canopy.
// Connect just this end to the surveyed side walls. Units are metres.
export const ramoFront = [
  [0.38, -35.61],
  [1.78, -35.59],
  [2.52, -37.81],
  [5.81, -37.81],
  [6.56, -35.66],
  [9.61, -35.64],
  [10.02, -35.26],
  [10.39, -34.1],
  [13.01, -34.08],
  [13.4, -35.26],
  [13.78, -35.58],
  [16.93, -35.55],
  [17.62, -37.79],
  [20.75, -37.78],
  [21.48, -35.53],
  [23.38, -35.55],
  [24.47, -38.83],
  [24.47, -41.61],
]
export const ramoStart = 42

// Approach positions face the doors on the inclined returns. The western
// opening and door heights are better documented than the eastern finish.
export const ramoDoors = [
  { edge: 3, base: 0.719, x: 4.73, z: -36.23, yaw: 1.235 },
  { edge: 11, base: 0.578, x: 18.73, z: -36.24, yaw: -1.272 },
]
export const ramoCanopy = {
  x: 11.7,
  z: -33.543,
  width: 2.674,
  depth: 1.23,
  bottom: 3.018,
  top: 3.38,
}

export function atRamoDoor({ x, z }) {
  return ramoDoors.find(({ x: u, z: v }) => (x - u) ** 2 + (z - v) ** 2 < 2.65 ** 2 && z < -33.94)
}
