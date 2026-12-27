import { painted } from './roomKit'
import { bench } from './roomFurniture'
import { glazing, services } from './hameetmanFixtures'

const ink = '#25262b'
const sand = '#c79860'
const dark = '#393b40'
const orange = '#ea6c20'
const pi = Math.PI

function storeType(text, color) {
  return painted(512, 110, (c, w, h) => {
    c.fillStyle = color
    c.font = 'bold 91px sans-serif'
    c.textAlign = 'center'
    c.fillText(text, w / 2, h * .8, w - 13)
  })
}

function merchandise(k, x, label) {
  const { box, solid, panel } = k
  const shades = ['#d07529', '#293e50', '#363c40', '#1f2529', '#bcc2bc']
  solid(x, .33, 1.205, 4.38)
  box(x, .088, .33, 1.205, .176, 4.38, ink)
  for (let i = -2; i <= 2; i++) {
    const z = .33 + i * .866
    for (let n = 0; n < 5; n++) {
      const y = .183 + n * .274
      box(x, y, z, 1.211, .026, .861, n === 4 ? '#586263' : '#455054', 'metal')
      if (n === 4) break
      for (const s of [-1,1]) {
        for (const t of [-1,1]) {
          const u = x + s * .298, v = z + t * .212
          const tone = shades[Math.floor(k.random() * shades.length)]
          if (i === 2 && x > 0 && t === 1) {
            // Caps and stitched front panels at the end of the right rack.
            k.oval(u, y + .114, v - .049, .32, .211, .276, tone, 'upholstery')
            k.oval(u, y + .049, v + .076, .307, .041, .229, ink)
            box(u, y + .117, v + .091, .094, .05, .009, orange)
            continue
          }
          for (let l = 0; l < 3; l++)
            box(u, y + .048 + l * .077, v, .543 - l * .009, .073, .373, l === 0 ? ink : tone)
          box(u + s * .271, y + .169, v, .012, .068, .108, '#dfd6c7')
        }
      }
    }
    box(x, .742, z + .43, 1.2, 1.15, .016, '#a0c7cf', 'glass')
  }
  // Upright sample shirts above the glass shelving face the main aisle.
  const f = k.fixture(x, 1.98, 0)
  f.box(0, 1.697, 0, .031, .79, .031, '#a09e8e', 'metal')
  f.box(0, 1.78, 0, .517, .63, .056, ink)
  for (const s of [-1,1])
    f.box(s * .309, 1.974, 0, .178, .223, .055, ink, 'matte', 0, 0, .42 * s)
  f.oval(0, 2.083, .018, .186, .091, .063, '#171514')
  panel(x, 1.914, 2.014, .451, .096, label)
}

function readingRack(k, x, z) {
  const { box, solid } = k
  solid(x, z, 1.32, 1.987)
  box(x, .656, z, .16, 1.303, 1.968, ink)
  for (let j = 0; j < 4; j++) {
    const y = .103 + j * .386
    box(x, y, z, 1.32, .042, 1.977, '#342f2e')
    if (j === 3) break
    for (let i = 0; i < 23; i++) {
      const v = z - .916 + i * .082
      const h = .194 + k.random() * .133
      const hue = ['#235980', '#943b20', '#d3cabe', '#434251', '#24605f'][Math.floor(k.random() * 5)]
      for (const s of [-1,1]) {
        box(x + s * .451, y + .022 + h / 2, v, .291, h, .075, hue)
        box(x + s * .598, y + h - .032, v, .005, .021, .059, '#f1d8b7')
      }
    }
  }
}

export function caltechStore(k) {
  const { box, panel, w, d, solid } = k
  services(k)
  glazing(k, 0, -d, 0, w * 2 - .7, .126, 3.69, 8)
  glazing(k, -w, -1.1, pi / 2, 9.44, .145, 3.71, 7)
  const label = storeType('Caltech', '#faf7f4')
  merchandise(k, -1.694, label)
  merchandise(k, 1.694, label)
  readingRack(k, 4.081, 1.75)
  // Technology display tables backed by walnut wall slats.
  for (let i = 0; i < 19; i++) box(w - .112, 1.068 + i * .093, -2.915, .187, .081, 6.259, '#785340', 'wood')
  for (const z of [-4.87, -2.18]) {
    solid(4.48, z, 1.13, 2.11)
    box(4.48, .89, z, 1.13, .083, 2.11, sand, 'wood')
    for (const s of [-1,1]) {
      box(4.48, .431, z + s * .996, 1.097, .862, .089, sand, 'wood')
      const f = k.fixture(4.48, z + s * .535, -pi / 2)
      f.box(0, .951, 0, .555, .038, .329, '#c0c1be', 'metal')
      f.box(0, 1.123, -.181, .559, .329, .022, ink, 'metal', 0, -.193)
      f.box(0, 1.123, -.167, .532, .306, .009, '#447590', 'light', 0, -.193)
    }
  }
  // Glass vestibule faces the shop's existing display in storeLobby.js.
  glazing(k, 0, d, pi, 6.9, .065, 3.91, 6, false)
  for (const s of [-1,1]) {
    box(s * .145, 1.16, d - .203, .033, .58, .062, '#c2beb6', 'metal')
    box(s * .577, 2.68, d - .11, 1.153, .061, .11, dark)
  }
  panel(0, 2.98, d - .186, 1.68, .361, storeType('Caltech Store', orange), pi)
  return { customDoor: true }
}

function rail(k, x, z, length, yaw) {
  const f = k.fixture(x, z, yaw)
  f.box(0, 1.061, 0, length, .052, .068, ink, 'metal')
  const posts = Math.ceil(length / 1.2)
  for (let i = 0; i <= posts; i++) f.box(length * (i / posts - .5), .53, 0, .056, 1.06, .056, ink, 'metal')
  for (let i = 1; i <= 9; i++) f.box(0, i * .105, 0, length, .012, .012, '#797979', 'metal')
}

// The return flight is visible below the gallery. The actual landing is a
// level walking surface and the guard around the light well blocks falls.
export function overlook(k) {
  const { box, drum, w, d, solid } = k
  services(k)
  glazing(k, .49, -d, 0, 7.3, -3.41, 3.41, 5)
  for (let i = 0; i < 32; i++) box(-3.107 + .229 * i, 0, -d + .161, .026, 6.94, .073, '#9f9990', 'metal')
  // Cut the well on the floor mesh grid (48 intervals per direction).
  const left = -w / 2, front = d / 6
  solid((w + left) / 2, (front - d) / 2, w - left, front + d, false)
  rail(k, left, (front - d) / 2, front + d, pi / 2)
  rail(k, (w + left) / 2, front, w - left, 0)
  box(left, -1.76, (front - d) / 2, .128, 3.52, front + d, '#c6c0b6')
  box((w + left) / 2, -1.76, front, w - left, 3.52, .129, '#c6c0b6')
  box(w - .062, -1.76, (front - d) / 2, .127, 3.52, front + d, '#c6c0b6')
  box(.5, -1.83, -d + .01, 7.95, 3.67, .037, '#c6c0b6')
  for (let i = 0; i < 11; i++) {
    const x = left + 1.24 + i * .293, y = -.136 - i * .17
    box(x, y, -1.14, .296, .164, 1.38, '#95928a')
    for (const s of [-1, 1]) {
      const z = -1.14 + s * .69
      if (i % 2 === 0) box(x, y + .537, z, .032, 1.01, .032, ink)
    }
  }
  for (const s of [-1, 1]) {
    const z = -1.14 + s * .69
    box(.51, -1.14, z, 3.75, .18, .077, dark, 'metal', 0, 0, -.527)
    box(.51, .06, z, 3.75, .062, .062, dark, 'metal', 0, 0, -.527)
  }
  box(-1.664, -.064, -1.14, 1.23, .129, 1.42, '#97938d')
  box(3.173, -1.96, -1.14, 2.433, .132, 1.42, '#99938b')
  // Pendant shades over the void and a two-part lounge seat by the rail.
  for (const [x, y] of [[1.08, 2.32], [1.49, 2.02], [2.21, 2.58], [3.13, 1.91]]) {
    drum(x, (3.82 + y) / 2, -2.96, .014, 3.82 - y, .014, ink)
    for (let j = 0; j < 3; j++) {
      const diameter = [.58, .675, .42][j]
      k.oval(x, y - j * .098, -2.96, diameter, .095, diameter, sand, 'wood')
      drum(x, y - j * .098 - .051, -2.96, diameter * .61, .035, diameter * .61, '#ffe8a4', 'light')
    }
  }
  bench(k, 1.43, 1.29, 1.91, 0, '#ce985f', 2, false)
  for (const x of [.96, 1.904]) k.rounded(x, .726, 1.214, .61, .536, .182, '#edc98f', 'fabric', 0, -.237)
  for (const s of [-1,1]) {
    box(-w + .057, 1.17, -.6 + s * .405, .109, 2.34, .804, '#aaacae', 'metal')
    box(-w + .084, 1.17, -.6 + s * .867, .16, 2.34, .113, dark, 'metal')
    box(-w + .111, 1.09 + s * .036, .596, .059, .04, .04, '#90b493', 'light')
  }
  box(-w + .082, 2.395, -.6, .16, .113, 1.85, dark, 'metal')
  box(-w + .074, 1.12, .596, .056, .214, .11, '#656263')
  return { ramp: (x, z) => x > left + .01 && z < front - .01 ? -3.48 : 0 }
}
