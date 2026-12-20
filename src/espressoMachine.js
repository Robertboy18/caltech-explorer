// Staff side in FER, June 2019. The three-group Linea's 93 × 56 × 45.5 cm
// envelope is a scale reference. Model variant and fitting heights are estimates.
// x,y,z marks the bottom of the centre spouts, shared by steam and the barista.
export const espresso = {
  x: 2.339,
  y: 1.341,
  z: -0.55,
  grate: 1.222,
  board: 1.07,
  start: 1940,
  end: 2690,
}

export function espressoMachine({ box, drum, cone }) {
  const metal = '#adadae',
    dark = '#202027',
    black = '#25242c',
    bright = '#d9dae0',
    half = Math.PI / 2
  const { x, y, z, grate } = espresso
  const button = (cx, cy, cz, w, h, c) => drum(cx, cy, cz, w, h, w, c, 'metal', 0, 0, half)
  // Stainless cabinet. Leave daylight beneath the projecting drip tray.
  box(2.04, 1.299, z, 0.36, 0.41, 0.927, metal, 'metal')
  box(2.1, 1.456, z, 0.493, 0.1, 0.93, bright, 'metal')
  box(2.22, 1.317, z, 0.01, 0.18, 0.923, '#72757b', 'metal')
  box(1.855, 1.32, z, 0.014, 0.126, 0.906, '#46484c', 'metal')
  for (const h of [1.138, 1.252, 1.388, 1.49])
    box(1.844, h, z, 0.016, 0.012, 0.914, bright, 'metal')
  box(1.841, 1.445, z, 0.017, 0.053, 0.181, bright, 'metal')
  box(1.829, 1.445, z, 0.009, 0.017, 0.15, '#b02c27')
  for (const s of [-1, 1]) {
    const end = z + s * 0.463
    box(2.075, 1.308, end, 0.43, 0.393, 0.018, metal, 'metal')
    box(2.31, 1.452, end, 0.089, 0.106, 0.017, dark)
    for (let i = 0; i < 7; i++)
      box(1.948 + i * 0.035, 1.43, end + s * 0.011, 0.014, 0.09, 0.004, dark)
    for (const foot of [1.91, 2.388]) {
      drum(foot, 1.108, z + s * 0.43, 0.036, 0.114, 0.036, metal, 'metal')
      drum(foot, 1.064, z + s * 0.43, 0.04, 0.026, 0.04, dark)
    }
    // End knobs, steel wands, dark sleeves and boiler gauges.
    const at = z + s * 0.396
    button(2.38, 1.46, at, 0.06, 0.073, dark)
    button(2.42, 1.46, at, 0.032, 0.009, metal)
    drum(2.352, 1.335, at, 0.012, 0.17, 0.012, bright, 'metal', 0, 0, 0.4)
    drum(2.339, 1.366, at, 0.021, 0.043, 0.021, dark, 'matte', 0, 0, 0.4)
    for (const [face, cy, cz] of [
      [2.281, 1.32, at],
      [2.405, 1.439, z + s * 0.124],
    ]) {
      button(face - 0.033, cy, cz, 0.062, 0.062, metal)
      button(face, cy, cz, 0.049, 0.005, bright)
      box(face + 0.003, cy + 0.004, cz, 0.004, 0.028, 0.004, dark, 'matte', 0, s * 0.63)
    }
  }
  box(2.319, grate - 0.041, z, 0.202, 0.064, 0.918, metal, 'metal')
  box(2.319, grate - 0.008, z, 0.194, 0.008, 0.901, '#35343d')
  box(2.414, grate - 0.005, z, 0.012, 0.01, 0.919, bright, 'metal')
  for (let i = -22; i <= 22; i++)
    box(2.315, grate - 0.003, z + i * 0.02, 0.192, 0.006, 0.009, bright, 'metal')
  for (const s of [-1, 0, 1]) {
    const at = z + s * 0.246
    // A paddle, stepped brew group, twin spouts and sloping portafilter.
    box(2.36, 1.468, at, 0.039, 0.04, 0.136, dark)
    box(2.396, 1.47, at - 0.056, 0.064, 0.043, 0.051, dark)
    drum(x, 1.403, at, 0.118, 0.03, 0.118, metal, 'metal')
    drum(x, 1.38, at, 0.099, 0.021, 0.099, bright, 'metal')
    drum(x, 1.366, at, 0.078, 0.016, 0.078, metal, 'metal')
    drum(2.46, 1.365, at, 0.032, 0.174, 0.032, dark, 'matte', 0, 0, half - 0.195)
    for (const side of [-1, 1])
      drum(x, y + 0.009, at + side * 0.022, 0.011, 0.018, 0.011, bright, 'metal')
    if (s) {
      cone(x, grate + 0.033, at, 0.093, 0.066, 0.093, black, 'matte', 0, Math.PI)
      drum(x, grate + 0.066, at, 0.092, 0.004, 0.092, black)
      drum(x, grate + 0.068, at, 0.083, 0.002, 0.083, '#101015')
      button(x, grate + 0.04, at + s * 0.05, 0.029, 0.009, black)
    }
  }
  // Cup warmer with stacks of saucers and upside-down porcelain.
  for (const shelf of [1.886, 2.317]) {
    drum(shelf, 1.56, z, 0.012, 0.913, 0.012, bright, 'metal', 0, half)
    for (const side of [-1, 1])
      drum(shelf, 1.532, z + side * 0.445, 0.012, 0.056, 0.012, bright, 'metal')
  }
  for (const offset of [-0.282, -0.112]) {
    for (let i = 0; i < (offset < -0.2 ? 8 : 10); i++) {
      drum(2.086, 1.512 + i * 0.013, z + offset, 0.162, 0.013, 0.162, black)
      drum(2.086, 1.517 + i * 0.013, z + offset, 0.165, 0.003, 0.165, '#dedddb')
    }
  }
  for (let col = 0; col < 6; col++) {
    const at = z - 0.365 + col * 0.145
    for (const row of [1.957, 2.229]) {
      cone(row, 1.543, at, 0.108, 0.074, 0.108, col < 4 ? black : '#eeeae0')
      drum(row, 1.58, at, 0.077, 0.005, 0.077, metal)
    }
  }
  // Grinder, dark beans below clear hopper rims, steel milk pitchers and cups.
  const grinder = -1.193
  drum(2.09, 1.245, grinder, 0.202, 0.385, 0.202, dark, 'metal')
  box(2.216, 1.481, grinder, 0.136, 0.382, 0.158, '#292834')
  for (const sign of [-1, 1]) {
    box(2.285, 1.36, grinder + sign * 0.038, 0.005, 0.013, 0.054, bright, 'metal')
    button(2.29, 1.336, grinder + sign * 0.038, 0.012, 0.011, metal)
  }
  button(2.285, 1.411, grinder, 0.063, 0.006, metal)
  button(2.289, 1.411, grinder, 0.055, 0.004, dark)
  box(2.291, 1.411, grinder, 0.003, 0.008, 0.048, bright, 'metal')
  drum(2.246, 1.244, grinder, 0.095, 0.136, 0.095, metal, 'metal')
  drum(2.09, 1.448, grinder, 0.234, 0.057, 0.234, dark, 'metal')
  cone(2.09, 1.594, grinder, 0.251, 0.245, 0.251, '#c5dfed', 'glass', 0, Math.PI)
  cone(2.09, 1.542, grinder, 0.218, 0.139, 0.218, '#42302c', 'matte', 0, Math.PI)
  drum(2.09, 1.723, grinder, 0.255, 0.018, 0.255, dark)
  // Inset knock box and the stainless cabinet below the white worktop.
  box(2.322, 1.054, grinder, 0.183, 0.007, 0.216, metal, 'metal')
  box(2.322, 1.058, grinder, 0.148, 0.003, 0.177, '#3a302f')
  drum(2.344, 1.065, grinder, 0.017, 0.187, 0.017, dark, 'matte', 0, half)
  for (const side of [-1, 1]) {
    const door = z + side * 0.303
    box(2.409, 0.535, door, 0.031, 0.871, 0.597, '#37383a')
    box(2.429, 0.535, door, 0.012, 0.85, 0.575, '#848689', 'metal')
    box(2.447, 0.865, door, 0.042, 0.036, 0.397, '#4b4b4d')
    box(2.473, 0.865, door, 0.028, 0.038, 0.41, metal, 'metal')
  }
  for (let i = 0; i < 2; i++) {
    const at = 0.025 + i * 0.139
    drum(2.32, 1.113, at, 0.111, 0.123, 0.111, bright, 'metal')
    drum(2.32, 1.175, at, 0.098, 0.003, 0.098, '#414047')
    for (let j = 0; j < 9 + i * 3; j++)
      cone(2.04, 1.12 + j * 0.011, at, 0.104, 0.138, 0.104, '#efebe8', 'matte', 0, Math.PI)
  }
}
