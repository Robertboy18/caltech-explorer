import { ExtrudeGeometry, Shape } from 'three'
import { painted } from '../../interiors/roomKit'
import { cream, gardenWindow, roundSet, sides, steel } from '../../interiors/roomDetails'
import { backBar, broadCounter } from './broadCounter'
import { courtGlass } from '../../interiors/courtGlass'

const pi = Math.PI
const frame = '#9da7ac'

// Use the existing room coordinates for arrival and for the table and
// counter footprints. The patio wraps around this simplified plan.
function entrance(k) {
  const { w, d, h } = k
  const view = courtGlass('broad')
  gardenWindow(k, 0, -d + .045, 0, 2 * w - .12, .05, h - .21, 7, frame, 4, view)
  gardenWindow(k, w - .06, 0, -pi / 2, 2 * d - .23, .31, h - .09, 11, frame, 4, view)
  const door = k.fixture(0, d - .06, pi)
  k.dayPanes.push(view(door, 1.736, 5.18, 3.45))
  for (const x of [-2.58, -1.16, 0, 1.16, 2.58])
    door.box(x, 1.74, .039, .082, 3.48, .09, frame, 'metal')
  for (const y of [.06, 2.42, 3.44])
    door.box(0, y, .048, 5.23, .091, .098, frame, 'metal')
  for (const s of sides) {
    door.box(.58 * s, .132, .071, 1.083, .249, .055, frame, 'metal')
    door.box(.58 * s, 1.06, .143, 1.024, .047, .044, steel, 'metal')
    door.box(.11 * s, 1.263, .139, .042, .451, .04, steel, 'metal')
    for (const [x, y] of [[.11, 1.473], [1.062, 1.06]])
      door.box(s * x, y, .065, .038, .035, .134, steel, 'metal')
  }
  door.panel(0, 2.733, .086, .57, .216, painted(192, 72, c => {
    c.fillStyle = '#215543'
    c.fillRect(0, 0, 192, 72)
    c.fillStyle = '#fffefa'
    c.font = 'bold 54px sans-serif'
    c.textAlign = 'center'
    c.fillText('EXIT', 96, 55)
  }))
}

// Official dining photo and 2024 walkthrough show short stepped lamps,
// a curved soffit with dark reveal and a screen above the pastry case.
// The radius, lamp spacing and menu graphics are estimates.
function soffit(k) {
  const { box, drum, h, w } = k
  const edge = new Shape()
  edge.moveTo(-w, 5.12)
  edge.lineTo(-.904, 5.12)
  edge.absarc(-4.332, -1.342, 3.428, 0, -pi / 2, true)
  edge.lineTo(-w, -4.77)
  edge.closePath()
  const lip = (depth) => new ExtrudeGeometry(edge, {
    bevelEnabled: false, curveSegments: 28, depth,
  }).rotateX(-pi / 2)
  k.profile('Counter cove', 'matte', lip(.728))(0, h - .816, 0, '#f6f3e9')
  k.profile('Counter reveal', 'matte', lip(.091))(0, h - .089, 0, steel)
  for (let x = -4.2; x < w; x += 1.2)
    box(x, h - .003, 0, .014, .012, 2 * k.d, '#aeadac')
  for (let z = -6; z < k.d; z += 1.2)
    box(0, h - .003, z, w * 2, .012, .013, '#aeadac')
  for (const x of [.2, 3.9]) for (const z of [-5.4, -1.8, 1.8, 5.4]) {
    drum(x, h - .019, z, .237, .04, .237, frame, 'metal')
    drum(x, h - .044, z, .18, .022, .18, '#fff4de', 'light')
  }
  for (const [x, z] of [[-1.42, -4.21], [-1.42, -2.28], [-1.42, -.33], [-1.5, 1.76], [-2.3, 3.23]]) {
    for (const [drop, width, height, color, material] of [
      [.02, .236, .047, steel, 'metal'],
      [.126, .129, .178, '#fff4dc', 'light'],
      [.087, .178, .037, frame, 'metal'],
      [.192, .194, .033, frame, 'metal'],
      [.225, .121, .036, '#fff6dc', 'light'],
    ]) drum(x, h - .816 - drop, z, width, height, width, color, material)
  }
  const menu = painted(512, 288, c => {
    c.fillStyle = '#263b50'
    c.fillRect(0, 0, 512, 288)
    c.fillStyle = '#f8e4c1'
    c.font = 'bold 32px sans-serif'
    c.fillText('CAFÉ AT BROAD', 23, 49)
    c.fillStyle = '#82b6bd'
    c.fillRect(22, 66, 468, 3)
    c.font = '23px sans-serif'
    for (const [i, line] of ['Espresso', 'Cappuccino', 'Cold brew', 'Tea', 'Sandwiches', 'Salads', 'Soup', 'Pastries'].entries()) {
      c.fillStyle = '#f0f0e9'
      c.fillText(line, 24 + 236 * Math.floor(i / 4), 112 + 47 * (i % 4))
    }
  })
  const screen = k.fixture(-.756, 1.913, pi / 2 - .137)
  screen.box(0, 3.103, -.166, .162, .23, .343, steel)
  screen.box(0, 3.103, 0, 1.451, .853, .074, steel, 'metal', 0, .186)
  screen.panel(0, 3.093, .044, 1.376, .774, menu, 0, .186)
}

export function broadCafe(k) {
  entrance(k)
  soffit(k)
  backBar(k)
  broadCounter(k)
  for (let i = 0; i < 4; i++) roundSet(k, 3.88, 2.41 - 2.14 * i, .94, 3, '#705542', cream)
  return {
    customDoor: true,
    spawn: { x: 1.19, z: 4.84, yaw: -.63, pitch: .037 },
    paint(c) {
      c.fillStyle = '#77665577'
      for (let x = -5; x < k.w; x++) c.fillRect(x, -k.d, .011, k.d * 2)
      for (let z = -6; z < k.d; z++) c.fillRect(-k.w, z, k.w * 2, .011)
      c.fillStyle = '#403f42'
      c.fillRect(-1.018, 1.397, 1.097, 1.973)
      c.fillStyle = '#545250'
      for (let i = 0; i < 27; i++) c.fillRect(-.96, 1.45 + .069 * i, .97, .034)
    },
  }
}
