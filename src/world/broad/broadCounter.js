import { CylinderGeometry, ExtrudeGeometry, RingGeometry, Shape } from 'three'
import { painted } from '../../interiors/roomKit'
import { cream, sides, steel } from '../../interiors/roomDetails'

const silver = '#b2babd'
const dark = '#28282c'
const pi = Math.PI

// The single curved case sits left of two open chilled wells in the 2022
// walkthrough. Two glass leaves share a middle rail. Shelf depths follow
// the arc rather than running through the top of the display.
function bakery(k, z) {
  const { box } = k
  const x = -1.8, bottom = .566, radius = .72
  const glazing = new CylinderGeometry(radius, radius, 2.09, 12, 1, true, 0, pi / 2)
  glazing.rotateX(-pi / 2)
  k.profile('Display front', 'glass', glazing)(x, bottom, z, '#9dd6e1')
  const rim = new Shape()
  rim.absarc(0, 0, radius + .014, 0, pi / 2)
  rim.absarc(0, 0, radius - .027, pi / 2, 0, true)
  rim.closePath()
  const trim = k.profile('Case edge', 'metal', new ExtrudeGeometry(rim, {
    depth: .034, curveSegments: 10, bevelEnabled: false,
  }).translate(0, 0, -.017))
  for (const u of [-1.04, 0, 1.04]) trim(x, bottom, z + u, steel)
  const pane = new Shape()
  pane.moveTo(0, 0)
  pane.lineTo(radius - .014, 0)
  pane.absarc(0, 0, radius - .014, 0, pi / 2)
  pane.closePath()
  const end = k.profile('Case end', 'glass', new ExtrudeGeometry(pane, {
    depth: .011, curveSegments: 20, bevelEnabled: false,
  }))
  for (const s of sides) end(x, bottom, z + 1.04 * s - .0055, '#b8dae3')
  box(-1.69, .338, z, 1.24, .456, 2.14, silver, 'metal')
  box(-1.066, .508, z, .029, .09, 2.12, steel)
  box(-2.26, .92, z, .1, .716, 2.12, steel)
  box(-2.05, 1.274, z, .52, .047, 2.12, silver, 'metal')
  for (const s of sides)
    box(-2.05, .92, z + 1.041 * s, .52, .71, .035, silver, 'metal')
  for (let j = 0; j < 3; j++) {
    const rise = .048 + .222 * j
    const y = bottom + rise
    const front = x + Math.sqrt(radius ** 2 - (rise + .018) ** 2) - .061
    const width = front + 2.22
    box(front - width / 2, y, z, width, .032, 2.055, '#c8d2d3', 'metal')
    box(-2.14, y + .14, z, .05, .024, 2.053, '#fff2ca', 'light')
    for (let i = 0; i < 8; i++) {
      const v = z + (i - 3.5) * .247
      const tint = ['#b45d25', '#d69a48', '#e7b261'][j]
      if (j === 0) {
        k.cone(front - .19, y + .065, v, .161, .099, .161, '#83482c', 'matte', 0, pi)
        k.oval(front - .19, y + .123, v, .18, .088, .18, tint)
      } else {
        k.oval(front - .19, y + .068, v, .22, .106, .177, tint)
        box(front - .048, y + .031, v, .03, .054, .135, '#fff5dc')
      }
    }
  }
}

function chilled(k, z) {
  const { box } = k
  // Leave a real recess beneath the black top, with a sloping sill.
  box(-2.068, .562, z, .484, .88, 2.14, '#77797b', 'metal')
  box(-1.69, .223, z, 1.24, .21, 2.14, silver, 'metal')
  box(-1.442, .414, z, .81, .073, 1.994, '#91a2ac', 'metal', 0, 0, -.217)
  box(-1.69, .936, z, 1.24, .13, 2.14, silver, 'metal')
  box(-1.18, .864, z, .076, .026, 1.918, '#fcf6df', 'light')
  for (const s of sides) box(-1.446, .596, z + s * 1.03, .76, .556, .08, silver, 'metal')
  box(-1.559, .721, z, .549, .033, 1.994, '#596269', 'metal')
  for (let j = -3; j <= 3; j++)
    box(-1.52, .789, z + j * .269, .338, .104, .237, '#d2b894')
  for (let i = -2; i <= 2; i++) {
    const v = z + i * .384
    box(-1.34, 1.113, v, .388, .107, .332, '#ded7c7')
    for (const s of sides)
      box(-1.34, 1.14, v + s * .163, .386, .15, .016, cream, 'matte', 0, -.24 * s)
    if (z > 0) {
      for (let j = -1; j <= 1; j++)
        k.oval(-1.35, 1.19 + .034 * (1 - Math.abs(j)), v + j * .09,
          .353, .093, .082, j === 0 ? '#e4ac32' : '#f3cf54', 'matte', j * .17, 0, -.19)
    } else for (let j = -1; j <= 1; j++)
      box(-1.31, 1.207, v + j * .085, .226, .168, .062, '#cbbfa2', 'matte', 0, -.1)
  }
}

export function broadCounter(k) {
  const { box } = k
  k.solid(-1.69, -.8, 1.24, 8.6)
  box(-1.73, .064, -.8, 1.14, .128, 8.54, steel)
  bakery(k, 2.41)
  for (const z of [.27, -1.87]) chilled(k, z)
  box(-1.69, .563, -4.01, 1.24, .878, 2.14, silver, 'metal')
  box(-1.69, 1.03, -1.87, 1.298, .06, 6.42, '#363237', 'granite')
  for (const z of [-2.88, -4.96]) {
    box(-1.27, 1.409, z, .055, .704, .044, dark)
    box(-1.49, 1.293, z, .059, .63, .04, dark, 'matte', 0, 0, -.782)
  }
  box(-1.27, 1.737, -3.92, .047, .046, 2.075, dark)
  box(-1.27, 1.44, -3.92, .013, .57, 2.05, '#dce7ed', 'glass')
  const collar = k.profile('Dispenser ring', 'metal', new RingGeometry(.026, .051, 16).rotateY(pi / 2))
  for (let i = -2; i <= 2; i++) {
    const z = -4.46 + i * .198
    k.drum(-1.06, .856, z, .139, .048, .139, dark, 'metal', 0, 0, pi / 2)
    collar(-1.034, .856, z, '#e3e4d9')
  }
  box(-1.916, 1.169, .773, .086, .224, .097, dark)
  box(-1.916, 1.389, .773, .082, .296, .437, dark, 'metal')
  box(-1.871, 1.394, .773, .012, .249, .392, '#40505a')
  for (const z of [2.9, 3.16, 3.32])
    k.cone(-2.013, 1.498, z, .119, .411, .119, cream, 'matte', 0, pi)
}

export function backBar(k) {
  const { box, w } = k
  const x = -w
  const tiles = painted(1024, 256, c => {
    c.fillStyle = '#c5b9a3'
    c.fillRect(0, 0, 1024, 256)
    const swatches = ['#a3553d', '#6d8958', '#4b5363', '#ae904d']
    let seed = 9601
    for (let u = 0; u < 64; u++) for (let v = 0; v < 16; v++) {
      seed = seed * 16807 % 2147483647
      c.fillStyle = seed % 10 === 0 ? swatches[(seed >> 6) % 4] : '#e9dfca'
      c.fillRect(16 * u, 16 * v, 15.5, 15.5)
    }
  })
  k.panel(x + .022, 1.83, -.243, 9.4, 2.35, tiles, pi / 2)
  box(x + .41, .548, 0, .805, 1.096, 9.16, '#a8a5a2', 'metal')
  box(x + .43, 1.111, 0, .87, .079, 9.2, '#423936', 'granite')
  k.solid(x + .41, 0, .81, 9.16)
  box(x + .224, 1.93, 2.37, .43, .036, 3.5, steel, 'metal')
  for (let i = 0; i < 19; i++) {
    const z = .79 + i * .176
    k.drum(x + .253, 2.07, z, .109, .25, .109, ['#693721', '#806432', '#748663'][i % 3])
    k.drum(x + .253, 2.223, z, .056, .067, .056, dark)
  }
  for (const z of [-1.25, -.37]) {
    box(x + .4, 1.7555, z, .7, 1.21, .875, dark)
    box(x + .755, 1.78, z, .014, 1.024, .794, '#779393', 'metal')
    for (let j = 0; j < 4; j++) {
      const y = 1.272 + .244 * j
      box(x + .786, y, z, .05, .025, .786, steel)
      for (let i = -2; i <= 2; i++)
        box(x + .777, y + .099, z + .145 * i, .031, .182, .103,
          ['#b06a43', '#e4d6a6', '#6d5b56', '#81945e'][j])
    }
    box(x + .817, 1.762, z, .01, 1.019, .798, '#c7dce9', 'glass')
  }
  for (const z of [-3.348, 2.233]) {
    box(x + .36, 1.417, z, .55, .539, 1.111, steel)
    box(x + .49, 1.628, z, .696, .194, 1.178, silver, 'metal')
    for (const s of sides) k.drum(x + .728, 1.469, z + s * .237, .078, .143, .078, dark)
  }
}
