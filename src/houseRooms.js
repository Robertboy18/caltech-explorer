import { bench, table, chair, chandelier } from './roomFurniture'
import { painted } from './roomKit'
import { gardenWindow, lamp, sides, bronze, cream, walnut, steel, coffer, circle } from './roomDetails'
const pi = Math.PI

export function lloyd(k) {
  const { box, w, d, h } = k
  gardenWindow(k, 0, -d + 0.073, 0, 5.13, 0.08, 2.87, 4, steel, 1)
  for (const s of sides) {
    for (let j = 0; j < 15; j++)
      k.drum(s * (2.42 + 0.15 * j), 1.54, -d + 0.24, 0.21, 3.08, 0.24, j % 2 ? '#5b4c43' : '#796957')
    box(s * 0.83, (h + 2.38) / 2, -2.72, 0.026, h - 2.38, 0.026, bronze)
    bench(k, s * 4.18, 0.41, 3.36, (-s * pi) / 2, '#926346', 3)
  }
  // Stained-glass billiard light, baize, rail diamonds and a racked set.
  const z = -2.93
  k.solid(0, z, 2.87, 1.58)
  for (const s of sides)
    for (const a of sides) k.drum(s * 1.1, 0.37, z + a * 0.51, 0.196, 0.74, 0.196, walnut, 'wood')
  box(0, 0.691, z, 2.87, 0.26, 1.56, walnut, 'wood')
  box(0, 0.833, z, 2.64, 0.024, 1.33, '#226748')
  for (const s of sides) {
    box(0, 0.844, z + s * 0.719, 2.87, 0.126, 0.146, '#995b2e', 'wood')
    box(s * 1.37, 0.844, z, 0.146, 0.126, 1.36, '#995b2e', 'wood')
    for (let i = -4; i <= 4; i++) {
      if (i % 4 === 0) k.drum(i * 0.326, 0.905, z + s * 0.658, 0.142, 0.016, 0.142, '#1d1816')
      else box(i * 0.326, 0.912, z + s * 0.72, 0.036, 0.009, 0.036, cream, 'matte', pi / 4)
    }
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j <= i; j++)
      k.oval(
        0.42 + 0.059 * i,
        0.882,
        z + (j - i / 2) * 0.067,
        0.066,
        0.066,
        0.066,
        ['#a92224', '#f9b53b', '#204694', '#221b18'][j % 4],
      )
  k.oval(-0.58, 0.882, z, 0.067, 0.067, 0.067, cream)
  box(0, 2.37, -2.72, 2.32, 0.51, 0.589, '#31271e')
  box(0, 2.096, -2.72, 2.23, 0.05, 0.55, '#fff2b9', 'light')
  k.panel(
    0,
    2.36,
    -2.412,
    2.22,
    0.446,
    painted(768, 156, (c, W, H) => {
      c.fillStyle = '#8d7547'
      c.fillRect(0, 0, W, H)
      for (let i = 0; i < 20; i++)
        for (let j = 0; j < 4; j++) {
          c.fillStyle = (i + j) % 2 ? '#ac965b' : '#cbb578'
          c.fillRect(i * 39, j * 39, 37, 37)
        }
      c.textAlign = 'center'
      c.font = 'bold italic 69px Georgia'
      for (let j = 0; j < 2; j++) {
        c.fillStyle = j ? '#ffcf45' : '#653822'
        c.fillText('Lloyd House', 389 - j * 4, 69 - j * 4)
        c.fillText('Billiards', 389 - j * 4, 142 - j * 4)
      }
      for (const x of [61, 707]) {
        circle(c, x, 78, 46, '#36281b')
        circle(c, x, 78, 25, cream)
        c.fillStyle = '#322a24'
        c.font = 'bold 34px Georgia'
        c.fillText('8', x, 89)
      }
    }),
  )
  return { spawn: { x: 0.184, z: 1.38, yaw: -0.073, pitch: -0.039 } }
}

function hallway(k, dark) {
  const { box, w, d, h } = k
  const panel = painted(640, 768, (c, W, H) => {
    if (dark) {
      c.fillStyle = '#292532'
      c.fillRect(0, 0, W, H)
      for (let j = 0; j < 12; j++)
        for (let i = 0; i < 5; i++) {
          c.fillStyle = (i + j) % 2 ? '#514f58' : '#49454f'
          c.fillRect(133 * i - (j % 2) * 39, j * 66, 130, 63)
        }
      for (let i = 0; i < 18; i++) {
        const x = i * 39,
          y = 655 - k.random() * 342
        for (let j = 0; j < 3; j++) {
          c.fillStyle = ['#244887', '#287cbc', '#78c6e6'][j]
          c.beginPath()
          c.moveTo(x - 47 + j * 16, H)
          c.lineTo(x - 28, 636 + j * 50)
          c.lineTo(x + 24, y + j * 66)
          c.lineTo(x + 19, 616 + j * 56)
          c.lineTo(x + 47 - j * 14, H)
          c.fill()
        }
      }
    } else {
      c.fillStyle = '#ece3c7'
      c.fillRect(0, 0, W, H)
      for (const [x, y, dx, dy] of [
        [14, 14, 612, 740],
        [33, 33, 574, 702],
      ]) {
        c.fillStyle = '#34353a'
        c.fillRect(x, y, dx, dy)
        c.fillStyle = '#efe7cd'
        c.fillRect(x + 5, y + 5, dx - 10, dy - 10)
      }
      c.save()
      c.translate(306, 351)
      c.rotate(-0.74)
      c.textAlign = 'center'
      c.fillStyle = '#bb3825'
      c.font = 'bold 202px sans-serif'
      c.fillText('GO', 0, 56)
      c.restore()
      c.fillStyle = '#b93722'
      c.fillRect(99, 598, 435, 32)
      c.beginPath()
      c.moveTo(55, 614)
      c.lineTo(167, 557)
      c.lineTo(167, 671)
      c.fill()
    }
  })
  box(0, h - 0.04, 0, w * 2, 0.09, d * 2, dark ? '#28252f' : cream)
  for (const s of sides) {
    box(s * (w - 0.061), h / 2, 0, 0.13, h, d * 2, dark ? '#37303a' : '#c2cbb7')
    for (let i = 0; i < 7; i++) {
      const z = -8.62 + 2.845 * i
      const f = k.fixture(s * (w - 0.15), z, (-s * pi) / 2)
      f.box(-0.66, 1.109, 0, 1.106, 2.218, 0.108, dark ? '#995e37' : cream, 'wood')
      f.box(-1.05, 1.016, 0.096, 0.074, 0.128, 0.073, bronze, 'metal')
      if (dark || i % 3 === 0) f.panel(0.716, 1.19, 0.021, 1.32, 2.34, panel)
      else {
        const tint = ['#b72f27', '#ddbe38', '#296363', '#596899'][i % 4]
        f.box(0.69, 1.204, 0.052, 1.27, 2.34, 0.056, cream)
        f.box(0.69, 2.102, 0.095, 1.18, 0.43, 0.05, tint)
        f.drum(0.69, 1.18, 0.102, 0.703, 0.039, 0.703, tint, 'matte', 0, pi / 2)
        f.drum(0.69, 1.18, 0.131, 0.51, 0.039, 0.51, cream, 'matte', 0, pi / 2)
      }
      if (dark) f.box(0, h - 0.125, 0.11, 2.66, 0.039, 0.064, '#ecd4ff', 'light')
    }
  }
  for (let j = -3; j <= 3; j++)
    k.drum(0, h - 0.165, j * 2.78, dark ? 0.16 : 0.69, 0.126, dark ? 0.16 : 0.69, '#fff5e3', 'light')
  gardenWindow(k, 0, -d + 0.05, 0, 2.08, 0.119, 2.36, 3)
  return { spawn: { x: dark ? -0.427 : 0.47, z: 5.65, yaw: dark ? 0.27 : -0.25, pitch: -0.048 } }
}

export const blacker = (k) => hallway(k, true)
export const venerable = (k) => hallway(k, false)

export function fleming(k) {
  const { box, w, d, h } = k
  coffer(k, 4, 7, '#bf8656', '#deac7a')
  box(0, h / 2, -d + 0.03, 2 * w, h, 0.09, '#a42532')
  k.panel(
    -2.54,
    3.55,
    -d + 0.097,
    1.81,
    2.04,
    painted(384, 448, (c) => {
      c.fillStyle = '#a2252f'
      c.fillRect(0, 0, 384, 448)
      c.fillStyle = cream
      c.font = 'bold 418px Georgia'
      c.fillText('F', 44, 372)
    }),
  )
  for (const s of sides) {
    box(s * (w - 0.05), 0.66, 0, 0.125, 1.32, 2 * d, walnut, 'wood')
    for (let i = -2; i <= 2; i++) {
      const z = 4.21 * i
      gardenWindow(k, s * (w - 0.137), z, (-s * pi) / 2, 2.44, 0.97, 4.21, 2, cream, 3)
      for (const a of sides)
        for (let j = 0; j < 6; j++)
          k.drum(
            s * (w - 0.24),
            2.24,
            z + a * (1.077 + j * 0.104),
            0.21,
            4.39,
            0.135,
            j % 2 ? '#7f1122' : '#ac2834',
          )
    }
    for (const z of [-6.45, -1.86, 2.73, 7.32]) {
      table(k, s * 2.85, z, 1.14, 4.51, 0.775, '#d8a466')
      for (const a of sides)
        for (let j = 0; j < 5; j++)
          chair(k, s * 2.85 + a * 0.894, z - 1.68 + j * 0.84, (-a * pi) / 2, '#9d2433')
    }
  }
  for (const z of [-6, 0, 6]) chandelier(k, 0, z, h, 3.73, 0.74)
  return { spawn: { x: -0.42, z: 8.98, yaw: 0.1, pitch: 0.084 } }
}
