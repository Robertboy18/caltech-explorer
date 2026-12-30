import { painted } from './roomKit'
import { sides, cream, walnut, steel, gardenWindow, roundSet } from './roomDetails'
export { bechtel } from './bechtelDining'
export { athenaeum } from './world/athenaeumDining'

const pi = Math.PI

export function broadCafe(k) {
  const { box, w, d, h } = k
  gardenWindow(k, 0, -d + 0.045, 0, 2 * w - 0.12, 0.05, h - 0.21, 7, '#97a4a6')
  gardenWindow(k, w - 0.06, 0, -pi / 2, 2 * d - 0.23, 0.34, h - 0.09, 9, steel)
  // The curved bulkhead aligns with the refrigerated case.
  for (let i = 0; i < 28; i++) {
    const a = (i * pi) / 56
    box(-4.96 + 4 * Math.cos(a), h - 0.36, 1.36 + 4 * Math.sin(a), 0.27, 0.73, 0.25, cream, 'matte', -a)
  }
  box(-3.12, h - 0.406, -1.69, 4.56, 0.82, 6.24, cream)
  const menu = painted(768, 256, (c) => {
    c.fillStyle = '#234036'
    c.fillRect(0, 0, 768, 256)
    for (let i = 0; i < 3; i++) {
      c.font = 'bold 26px Georgia'
      c.fillStyle = '#f9eac9'
      c.fillText(['COFFEE', 'LUNCH', 'BAKERY'][i], 22 + 254 * i, 42)
      c.font = '20px Georgia'
      for (let j = 0; j < 4; j++)
        c.fillText(
          [
            'Espresso',
            'Cappuccino',
            'Café au lait',
            'Cold brew',
            'Sandwiches',
            'Salads',
            'Daily soup',
            'Wraps',
            'Scones',
            'Croissants',
            'Muffins',
            'Cookies',
          ][i * 4 + j],
          24 + 254 * i,
          85 + 43 * j,
        )
    }
  })
  k.panel(-0.82, 3.19, -1.72, 4.27, 0.82, menu, pi / 2)
  for (let i = 0; i < 23; i++) {
    const z = 3.29 - i * 0.31
    box(-w + 0.061, 1.93, z, 0.146, 2.82, 0.302, cream)
    box(-w + 0.14, 1.39 + 0.225 * ((i * 7) % 6), z, 0.035, 0.194, 0.173, i % 2 ? '#854128' : '#79613d')
    k.drum(-w + 0.48, 1.34, z, 0.11, 0.5, 0.12, i % 3 ? '#9c5a31' : '#467952')
  }
  box(-w + 0.41, 0.617, 0, 0.806, 1.2, 9.16, '#a8a5a2', 'metal')
  k.solid(-w + 0.41, 0, 0.81, 9.16)
  k.solid(-1.69, -0.8, 1.24, 8.6)
  for (let i = 0; i < 4; i++) {
    const z = 2.41 - 2.14 * i
    box(-1.69, 0.39, z, 1.24, 0.78, 2.12, '#a5a6a3', 'metal')
    k.drum(-1.66, (h + 2.25) / 2, z, 0.026, h - 2.25, 0.026, steel)
    k.cone(-1.66, 2.27, z, 0.44, 0.24, 0.44, steel, 'metal')
    k.oval(-1.66, 2.145, z, 0.36, 0.13, 0.36, '#ffeac8', 'light')
    if (i < 2) {
      for (let j = 0; j < 3; j++) {
        box(-1.61, 0.8 + j * 0.223, z, 1.02, 0.026, 2.07, '#cacfc9', 'metal')
        for (let n = 0; n < 6; n++)
          k.oval(
            -1.33,
            0.867 + j * 0.223,
            z - 0.85 + n * 0.33,
            0.23,
            0.106,
            0.168,
            j === 0 ? '#af6839' : '#edbb69',
          )
      }
      for (const s of sides) box(-1.67, 1.105, z + s * 1.026, 1.17, 0.76, 0.04, steel)
      for (let t = 0; t < 8; t++) {
        const a = ((t + 0.5) * pi) / 16
        box(
          -1.78 + 0.72 * Math.cos(a),
          0.779 + 0.72 * Math.sin(a),
          z,
          0.03,
          0.148,
          2.04,
          '#b7dcea',
          'glass',
          0,
          0,
          a,
        )
      }
    } else {
      box(-1.69, 1, z, 1.24, 0.48, 2.1, walnut)
      box(-1.69, 1.25, z, 1.3, 0.081, 2.14, '#403831', 'granite')
      box(-1.9, 1.54, z, 0.09, 0.43, 0.67, steel, 'metal')
    }
    roundSet(k, 3.88, z, 0.94, 3, '#705542')
  }
  return { spawn: { x: 1.19, z: 4.84, yaw: -0.63, pitch: 0.037 } }
}
