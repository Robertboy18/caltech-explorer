import { painted } from './roomKit'
import { bench } from './roomFurniture'
import { glazing, services } from './hameetmanFixtures'

const ink = '#25262b'
const sand = '#c79860'
const dark = '#393b40'
const orange = '#ea6c20'
const pi = Math.PI

function storeType(text, color) {
  return painted(text.length === 1 ? 88 : 512, 110, (c, w, h) => {
    c.fillStyle = color
    c.font = 'bold 91px sans-serif'
    c.textAlign = 'center'
    c.fillText(text, w / 2, h * .8, w - 13)
  })
}

function merchandise(k, x, label) {
  const { box, solid, panel } = k
  const shades = ['#cb5823', '#37517a', '#343639', '#25252b', '#c9cdce']
  solid(x, .33, 1.205, 4.38)
  box(x, .088, .33, 1.205, .176, 4.38, ink)
  for (let i = -2; i <= 2; i++) {
    const z = .33 + i * .866
    for (let n = 0; n < 5; n++) {
      const y = .183 + n * .274
      box(x, y, z, 1.211, .022, .861, '#526460', 'metal')
      if (i === 2) box(x, y, z + .433, 1.21, .024, .018, '#a3c1b3', 'metal')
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
          box(u + s * .269, y + .132, v, .008, .056, .108, '#dfd6c7')
          if (i === 2 && t === 1) box(u, y + .139, v + .19, .143, .036, .009, '#c7b68f')
        }
      }
    }
    box(x, .739, z + .43, 1.199, 1.11, .012, '#b3d2ce', 'glass')
    for (const s of [-1, 1])
      box(x + s * .598, .739, z + .439, .014, 1.11, .015, '#9fbdb7', 'metal')
  }
  // Sample apparel on top of the stock faces the central aisle.
  for (const i of [-1, 0, 1]) {
    const u = x + .393 * i
    box(u, 1.397, 1.664, .329, .205, .365, i === 0 ? '#9b5839' : '#384972', 'upholstery')
    box(u, 1.401, 1.853, .127, .043, .02, '#cf9760')
  }
  const f = k.fixture(x, 1.98, 0)
  f.box(0, 1.697, 0, .031, .79, .031, '#a09e8e', 'metal')
  f.box(0, 1.78, 0, .517, .63, .056, ink)
  for (const s of [-1,1])
    f.box(s * .309, 1.974, 0, .178, .223, .055, ink, 'matte', 0, 0, .42 * s)
  f.oval(0, 2.083, .018, .186, .091, .063, '#171514')
  panel(x, 1.914, 2.014, .451, .096, label)
  f.box(0, 1.811, .032, .314, .016, .007, orange)
  f.box(0, 1.696, .032, .184, .111, .007, x > 0 ? '#9b3e22' : '#424e6b')
}

function readingRack(k, x, z) {
  const { box, solid } = k
  solid(x, z, 1.32, 1.987)
  box(x, .656, z, .16, 1.303, 1.968, ink)
  for (let j = 0; j < 4; j++) {
    const y = .103 + j * .386
    box(x, y, z, 1.32, .042, 1.977, '#342f2e')
    if (j === 3) break
    // The low display carries face-out books, with a few stacked flat.
    for (let i = -3; i <= 3; i++) {
      const v = z + i * .278
      const h = .218 + k.random() * .083
      const hue = ['#235980', '#943b20', '#d3cabe', '#434251', '#24605f'][Math.floor(k.random() * 5)]
      for (const s of [-1,1]) {
        const u = x + s * .39
        if ((i + j) % 3 === 0) {
          for (let n = 0; n < 3; n++) box(u, y + .048 + n * .053, v, .317, .05, .231, n === 1 ? '#dedcce' : hue)
        } else {
          box(u, y + .025 + h / 2, v, .084, h, .219, hue)
          box(u + .044 * s, y + h - .056, v, .009, .042, .162, '#e6e2d7')
        }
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
  glazing(k, 0, d, pi, 6.9, .065, 3.91, 6, 'lobby')
  for (const s of [-1,1]) {
    box(s * .145, 1.16, d - .203, .033, .58, .062, '#c2beb6', 'metal')
    for (const y of [.913, 1.409]) box(s * .145, y, d - .118, .036, .037, .143, '#adb1af', 'metal')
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

// The glass picks up thin diagonal bands of reflected daylight. The table
// and chairs beyond are instanced with the landing furnishings.
function meetingReflections(c, w, h) {
  c.rotate(.21)
  c.fillStyle = '#eff6ff'
  for (const [x, width] of [[.27,.084],[.4,.032],[.86,.066]])
    c.fillRect(w*x,-h*.25,w*width,h*1.5)
}

// Stop short of the central exit. This is a view only, with no doorway.
function meetingPartition(k) {
  const left = 1.3, sill = .1, top = 2.91
  const width = k.w - left, height = top - sill, y = sill + height / 2
  const f = k.fixture(left + width / 2, k.d, pi)
  const reflection = f.panel(0, y, .049, width, height, painted(192, 168, meetingReflections))
  Object.assign(reflection.material, { alphaTest: 0, transparent: true, opacity: .053, depthWrite: false })
  // Complete the partition around the opening. Leave the simulator exit
  // in the same plane as the other rooms.
  const plaster = '#e3dbce'
  k.box((left-k.w-.2)/2,k.h/2,k.d+.1,k.w+left+.2,k.h,.2,plaster)
  k.box(left+width/2, (k.h+top)/2,k.d+.1,width,k.h-top,.2,plaster)
  k.box(left+width/2, sill/2,k.d+.1,width,sill,.2,'#514943')
  f.box(0, y, .058, width, height, .009, '#a5cadb', 'glass')
  for (let i = 0; i <= 3; i++)
    f.box((width - .058) * (i / 3 - .5), y, .095, .058, height, .103, ink, 'metal')
  for (const v of [sill, top]) f.box(0, v, .09, width, .069, .14, ink, 'metal')
}

// The return flight is visible below the gallery. The actual landing is a
// level walking surface and the guard around the light well blocks falls.
export function overlook(k) {
  const { box, drum, w, d, h, solid } = k
  box(0, h - .052, 0, 2 * w, .104, 2 * d, ink)
  // The dark transverse duct and three small downlights frame the stairs.
  box(0, h - .279, -1.19, 2 * w, .433, .96, '#26262a')
  for (const x of [-3.13, 0, 3.13]) {
    drum(x, h - .31, -.38, .013, .54, .013, '#a09a8c')
    drum(x, h - .727, -.38, .205, .381, .205, '#ded8c7')
    drum(x, h - .925, -.38, .19, .02, .19, '#fff0d2', 'light')
  }
  for (const x of [-1.85, 1.85]) {
    box(x, h - .28, -.698, .49, .31, .048, '#aca8a0')
    for (let i = -2; i <= 2; i++) box(x, h - .28 + .05 * i, -.67, .441, .028, .016, '#65625c')
  }
  glazing(k, .49, -d, 0, 7.3, -3.41, 3.41, 5, 'landing')
  glazing(k, w, -2.82, -pi / 2, .402, .68, 3.25, 1)
  box(w - .093, 2.41, -2.82, .095, .049, .402, ink)
  for (const y of [-1.51, 1.91]) box(.49, y, -d + .092, 7.3, .055, .062, dark, 'metal')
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
    for (let i = 1; i <= 7; i++)
      box(.51, .06 - i * .123, z, 3.41, .011, .011, '#797979', 'metal', 0, 0, -.527)
  }
  box(-1.664, -.064, -1.14, 1.23, .129, 1.42, '#97938d')
  box(3.173, -1.96, -1.14, 2.433, .132, 1.42, '#99938b')
  // Pendant shades over the void and a two-part lounge seat by the rail.
  for (const [x, y] of [[1.14, 2.32], [1.98, 2.61], [3.08, 2.02]]) {
    drum(x, (h + y) / 2, -2.96, .014, h - y, .014, ink)
    for (let j = 0; j < 3; j++) {
      const diameter = [.761, .554, .361][j]
      k.oval(x, y - j * .139, -2.96, diameter, .117, diameter, '#e0ba84', 'metal')
      drum(x, y - j * .139 - .085, -2.96, diameter * .51, .098, diameter * .51, '#ffe8b0', 'light')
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
  box(-w + .183, 1.43, .264, .043, .168, .123, ink)
  k.panel(-w + .208, 1.43, .264, .103, .125, storeType('2', '#f7f4eb'), pi / 2)
  box(-w + .074, 1.12, .596, .056, .214, .11, '#656263')
  meetingPartition(k)
  return { ramp: (x, z) => x > left + .01 && z < front - .01 ? -3.48 : 0 }
}
