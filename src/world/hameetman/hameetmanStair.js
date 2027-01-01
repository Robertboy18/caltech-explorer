import { painted } from '../../interiors/roomKit'

// The gallery and the store lobby are independent rooms. The 360 walk
// establishes the direction of the two runs. The 4.2 m storey, step count
// and setbacks are estimates fitted inside the existing guarded opening.
export const storey = 4.2
const steel = '#34363b'
const cable = '#8b8b87'
const start = -1.1, end = 2.38, count = 12
const run = end - start, rise = storey / (2 * (count + 1))
const upper = -3.27, lower = -1.67, half = .7

function flights({ box }, ground) {
  const turn = ground + (count + 1) * rise
  const midX = (start + end) / 2
  const length = Math.hypot(run, count * rise)
  for (const [z, dir] of [[lower, 1], [upper, -1]]) {
    const angle = Math.atan2(dir * count * rise, run)
    const mid = turn - dir * count * rise / 2
    for (let i = 0; i < count; i++) {
      const x = start + run * (i + .5) / count
      const y = turn - dir * (count - i) * rise
      box(x, y - rise / 2, z, run / count, rise, 2 * half, '#938e85')
      box(x - dir * .114, y - .012, z, .069, .029, 2 * half + .014, '#c2bbb1')
    }
    for (const edge of [z - half, z + half]) {
      const slope = (height, w, h, color, finish = 'metal') =>
        box(midX, mid + height, edge, length, h, w, color, finish, 0, 0, angle)
      // Painted strings stay matte, away from the polished counter probe.
      slope(-.15, .09, .26, steel, 'matte')
      slope(.953, .065, .058, steel)
      for (let i = 1; i <= 8; i++) slope(i * .106, .011, .011, cable)
      for (let i = 0; i <= count; i += 3) {
        const y = turn - dir * (count - i) * rise
        box(start + run * i / count, y + .418, edge, .043, 1.072, .043, steel, 'metal')
      }
    }
  }
  // Turn, outer guards and the short return between the inner strings.
  box((end + 4.31) / 2, turn - .1, -2.47, 4.31 - end, .2, 3.06, '#aba79e')
  for (const z of [upper - half, lower + half]) {
    box(4.22, turn + .47, z, .048, .95, .048, steel, 'metal')
    box(3.3, turn + .953, z, 1.84, .058, .065, steel, 'metal')
    for (let i = 1; i <= 8; i++) box(3.3, turn + i * .106, z, 1.84, .011, .011, cable, 'metal')
  }
  box(end, turn + .953, -2.47, .062, .058, .21, steel, 'metal')
  // Meet the inner face of the 128 mm guard support at -2.136.
  box(-1.618, ground + storey - .087, upper, 1.036, .174, 1.51, '#a39f97')
}

// A single painted view through the screen keeps the rear wall light
// without building the neighbouring structure inside either room.
function westLight(c, w, h) {
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#a5d5f9')
  sky.addColorStop(.42, '#fffcf0')
  sky.addColorStop(1, '#c0bea8')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#eee6d7'
  c.fillRect(0, 100, w, 272)
  c.fillStyle = '#c9bca3'
  c.fillRect(0, 95, w, 7)
  for (let i = -10; i < w; i += 56) {
    c.fillStyle = '#f9f5df'
    c.fillRect(i, 103, 56, 249)
    for (const y of [123, 198, 281]) {
      c.fillStyle = '#5c767d'
      c.fillRect(i + 6, y, 28, 54)
      c.fillStyle = '#9db9c2'
      c.fillRect(i + 8, y + 3, 26, 51)
      c.fillStyle = '#e8ddc6'
      c.fillRect(i + 19, y, 2, 54)
      c.fillRect(i, y + 54, 43, 5)
    }
  }
  c.fillStyle = '#454e52'
  c.fillRect(0, 298, 210, 62)
  for (let i = 1; i < 210; i += 31) {
    c.fillStyle = '#7d9b9c'
    c.fillRect(i, 313, 26, 44)
    c.fillStyle = '#b9dbe0'
    c.fillRect(i, 300, 26, 9)
  }
  c.fillStyle = '#939764'
  c.fillRect(0, 359, w, 53)
  c.fillStyle = '#dddace'
  c.fillRect(0, 412, w, 100)
  // Loose foliage in the upper right. The broken skyline leaves the
  // narrow windows behind the branches visible at the stair head.
  let seed = 51
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  c.fillStyle = '#80735f'
  c.fillRect(406, 139, 11, 247)
  for (let i = 0; i < 7; i++) {
    const angle = .41 * i - 1.23, y = 234 - i * 12
    c.save()
    c.translate(411, y)
    c.rotate(angle)
    c.fillRect(-3, -159, 6, 160)
    c.restore()
    for (let j = 0; j < 185; j++) {
      const a = j * 2.4, r = 81 * Math.sqrt(random())
      const u = 411 + Math.sin(angle) * 135 + r * Math.cos(a)
      const v = y - Math.cos(angle) * 143 + r * Math.sin(a)
      c.fillStyle = v < 95 ? '#8ba34db0' : j % 3 ? '#516e429c' : '#86973b80'
      c.beginPath()
      c.ellipse(u, v, 4 + random() * 11, 6, a, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = j % 2 ? '#e9dc8f95' : '#334e439e'
      c.fillRect(u - 2, v - 4, 6, 4)
    }
  }
  for (let i = 0; i < 358; i++) {
    c.fillStyle = i % 2 ? '#49683ba8' : '#acb246a8'
    c.beginPath()
    c.ellipse(random() * w, 350 + random() * 53, 16, 8, 0, 0, Math.PI * 2)
    c.fill()
  }
  c.fillStyle = '#d1eff533'
  c.fillRect(0, 0, w, h)
}

export function stairwell(k, ground) {
  const { box, panel } = k
  flights(k, ground)
  const y = ground + 3.84
  const view = panel(.49, y, -4.55, 7.3, 7.56, painted(512, 512, westLight))
  box(.49, y, -4.537, 7.3, 7.56, .009, '#b2d3dc', 'glass')
  for (let i = 0; i <= 5; i++)
    box(-3.16 + i * 1.46, y, -4.5, .054, 7.6, .093, steel, 'metal')
  for (const height of [.064, 2.45, 3.07, 4.87, 7.62])
    box(.49, ground + height, -4.5, 7.35, .055, .105, steel, 'metal')
  for (let i = 0; i < 36; i++) {
    const x = -3.16 + (i + .5) * 7.3 / 36
    const sill = x < -1.1 ? 3.11 : .07
    box(x, ground + (7.62 + sill) / 2, -4.435, .025, 7.62 - sill, .059, '#787770', 'metal')
  }
  // Recessed grille and projecting plaster band on the return wall.
  box(4.27, ground + 3.12, -2.5, .088, .89, 3.76, '#ded9cf')
  box(4.206, ground + 2.672, -2.5, .058, .045, 3.76, '#a29c93')
  box(4.292, ground + 2.429, -1.67, .038, .325, .876, '#67686b')
  for (let j = -3; j <= 3; j++)
    box(4.261, ground + 2.429 + j * .043, -1.67, .027, .019, .848, '#c4c5bf')
  return view
}
