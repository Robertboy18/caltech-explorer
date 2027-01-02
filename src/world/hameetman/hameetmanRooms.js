import { chair } from '../../interiors/roomFurniture'
import { carpet, glazing, rollingTable, services, shellChair } from './hameetmanFixtures'
import { caltechStore, overlook } from './hameetmanStore'
import { frautschi } from './hameetmanMusic'

// Destination indices are stable within building 051, not floor numbers.
// See docs/hameetman-center.md for the source photographs and estimates.
export const hameetmanSpaces = {
  1: ['Caltech Store', 6, 6.8, 4.2, caltechStore, '#afa79c'],
  2: ['Multipurpose room', 5.6, 8.4, 3.92, multipurpose, '#b5aea5'],
  3: ['Conference room', 4.35, 4.55, 3.73, conference, '#585453'],
  4: ['Prayer and meditation', 2.25, 3.2, 2.9, club, '#595652'],
  5: ['Club room 2', 2.3, 3.8, 2.9, club, '#524f4d'],
  6: ['Club room 3', 2.5, 4.9, 2.9, club, '#524f4d'],
  7: ['Club room 4', 2.45, 4.35, 2.9, club, '#524f4d'],
  8: ['Frautschi rehearsal hall', 7.4, 9.1, 6.25, frautschi, '#c4b797'],
  9: ['Upper landing', 4.4, 4.6, 3.82, upperLanding, '#a6a19b'],
}

const dark = '#292a2c'
const white = '#f9f6ed'
const pi = Math.PI

function multipurpose(k) {
  const { box, w, d, h } = k
  services(k, true)
  // Reverse view in the SFE gallery. Split the rear glazing around the
  // simulator exit because the photo does not establish an actual doorway.
  for (const s of [-1, 1]) glazing(k, 2.61 * s, d, pi, 2.61, .5, h - .42, 2)
  for (const z of [-3.81, 3.81])
    glazing(k, -w, z, pi / 2, 5.45, .52, h - .42, 4)
  for (let i = 0; i < 12; i++) {
    const z = (i - 5.5) * .685
    box(w - .054, 1.18, z, .095, 2.36, .678, '#af8264', 'wood')
    box(w - .12, 1.08, z + (i % 2 ? -.26 : .26), .063, .147, .02, dark, 'metal')
    if (i % 4 === 1) {
      box(w - .033, 2.965, z, .063, .5, 1.08, '#bcbab0')
      for (let j = -2; j <= 2; j++) box(w - .065, 2.965, z + .17 * j, .021, .47, .013, '#85837d')
    }
  }
  box(0, 1.82, -d + .056, 8.9, 2.57, .095, '#ebebe5')
  box(0, 3.18, -d + .17, 4.6, .17, .2, '#e0dfd6')
  box(0, 1.96, -d + .15, 4.36, 2.32, .028, '#fbfaf6')
  box(0, .795, -d + .16, 4.36, .03, .044, '#646464')
  // SFE supplies the screen. A projector is brought for each event.
  // The wheeled lectern is parked beside the projection wall.
  box(-3.7, .54, -6.04, .59, 1.08, .46, '#ddd9cf')
  box(-3.7, 1.09, -6.04, .69, .05, .52, dark, 'metal')
  box(-3.7, .774, -5.805, .586, .066, .032, dark)
  for (const s of [-1, 1]) box(-3.7 + .252 * s, .07, -6.04, .078, .14, .502, '#777978', 'metal')
  k.solid(-3.7, -6.04, .69, .52)
  for (let row = 0; row < 5; row++) {
    const z = -4.06 + row * 2.11
    for (const x of [-2.28, 0, 2.28]) {
      rollingTable(k, x, z, 2.26, false)
      for (const offset of [-.77, 0, .77])
        shellChair(k, x + offset, z + .578, pi, '#dc5128')
    }
  }
}

function meshChair(k, x, z, yaw) {
  const f = k.fixture(x, z, yaw)
  f.solid(0, 0, .53, .51)
  f.rounded(0, .465, 0, .48, .08, .48, '#8facbd', 'upholstery')
  f.rounded(0, .74, -.253, .493, .445, .031, '#86aabf', 'upholstery', 0, -.11)
  f.box(0, .23, 0, .068, .407, .068, '#52585a', 'metal')
  for (const s of [-1,1]) {
    f.box(s * .25, .675, -.034, .039, .037, .347, '#bec1bd', 'metal')
    f.box(s * .244, .71, -.251, .038, .488, .037, '#c4c4bd', 'metal', 0, -.11)
  }
  for (let i = 0; i < 5; i++) {
    const a = 2 * pi * i / 5
    f.box(.14 * Math.sin(a), .107, .14 * Math.cos(a), .031, .034, .295, '#a8a7a2', 'metal', a, .193)
    f.box(.28 * Math.sin(a), .041, .28 * Math.cos(a), .038, .08, .077, '#363438', 'matte', a)
  }
  k.seats.push({ x, z, y: 1.2, yaw: pi - yaw })
}

// Through the landing partition we only need the silhouette of each
// swivel chair. Full chairs in #051-3 keep their rollers and seat targets.
function distantChair({ box }, x, z, yaw, side) {
  const s = Math.sin(yaw), c = Math.cos(yaw)
  box(x,.465,z,.48,.08,.48,side ?? '#8facbd','upholstery',yaw)
  box(x-.253*s,.722,z-.253*c,.493,.445,.031,side ?? '#86aabf','upholstery',yaw,-.11)
  if (side) {
    for (const t of [-.188,.188]) box(x+t*c,.225,z-t*s,.04,.45,.32,dark,'metal',yaw)
  } else {
    box(x,.237,z,.068,.426,.068,'#52585a','metal')
    for (const a of [-.709,.709]) box(x,.036,z,.461,.067,.046,dark,'metal',a)
  }
}

function upperLanding(k) {
  const features = overlook(k)
  const [,w,d,h] = hameetmanSpaces[3]
  // The glazing is on the +x side of the conference room. The view
  // across the landing is estimated. No public passage is established.
  const f = k.fixture((1.3+k.w)/2,k.d+w+.2,pi/2)
  f.box(0,-.063,0,2*w,.134,2*d,'#585453')
  f.box(-w-.1,h/2,0,.2,h,d*2,white)
  for (const side of [-1,1]) f.box(0,h/2,side*(d+.1),2*w,h,.2,white)
  f.box(-w+.02,1.825,0,.04,2.83,2.44,dark)
  for (const z of [-.61,.61]) f.box(-w+.049,1.825,z,.031,2.72,1.14,'#cee1ec','skylight')
  furnishConference({ ...f,w,d,h }, true)
  return features
}

function conference(k) {
  furnishConference(k, false)
  return carpet(k)
}

function furnishConference(k, beyondGlass) {
  const place = beyondGlass ? distantChair : meshChair
  const { box, w, d, h } = k
  box(0, h - .04, 0, 2 * w, .08, 2 * d, '#27272c')
  box(0, h - .23, 0, 2.64, .36, 6.1, white)
  for (const s of [-1,1]) {
    box(0, h - .62, s * 2.33, 4.25, .1, .08, white, 'light')
    box(s * 1.97, h - .2, 0, .1, .28, 2 * d, dark)
    for (const t of [-1,1]) box(t * 1.4, h - .334, s * 2.33, .009, .53, .009, dark)
  }
  box(0, h - .62, 0, .086, .1, 4.61, white, 'light')
  if (!beyondGlass) {
    glazing(k, -w, 0, pi / 2, 2.44, .41, 3.24, 2, 'courtyard')
    glazing(k, w, 0, -pi / 2, 6.64, .104, 2.91, 6, 'hall')
  }
  box(w - .37, (h + 2.94) / 2, 0, .735, h - 2.94, 6.79, white)
  for (const z of [-2.6, 0, 2.6]) k.drum(w - .42, 2.932, z, .146, .021, .146, white, 'light')
  for (const s of [-1,1]) {
    box(3.43 * s, h / 2, -d + .29, 1.82, h, .58, '#efeee5')
    box(1.259 * s, 1.721, -d + .017, 2.511, 1.493, .03, '#fffdf2')
    if (!beyondGlass) k.solid(3.43 * s, -d + .29, 1.82, .58)
    box(1.85 * s, 1.84, -d + .052, 1.122, .985, .079, '#c8a584')
    const stack = beyondGlass ? distantChair : chair
    for (let i = 0; i < 4; i++) stack(k, -w + .431, s * (1.67 + i * .556), pi / 2, '#343539')
    for (const j of [-1.5, -.5, .5, 1.5]) {
      place(k, s * 2.05, j * .94, -s * pi / 2)
      place(k, j * .833, s * 2.345, s < 0 ? 0 : pi)
    }
    // Keep the four plank edges separate, with a thin join at the ends.
    box(s * 1.424, .757, 0, .772, .052, 3.06, '#e8c997', 'wood')
    box(0, .757, s * 1.91, 3.62, .052, .752, '#e8c997', 'wood')
    for (const t of [-1,1]) box(s * 1.51, .365, t * 1.77, .095, .73, .31, dark, 'metal')
  }
  if (!beyondGlass) k.solid(0, 0, 3.62, 4.57)
  box(0, 1.84, -d + .052, 2.14, .985, .079, '#c8a584')
  box(0, 2.97, -d + .29, 5.05, 1.04, .58, '#efeee5')
  box(0, .915, -d + .307, 5.05, .062, .61, '#e8e6db')
  if (!beyondGlass) k.solid(0, -d + .3, 5.05, .6)
  for (let n = 0; n < 10; n++) {
    const x = (n - 4.5) * .504
    box(x, .457, -d + .278, .498, .848, .55, '#706558', 'wood')
    box(x + (n % 2 ? -.18 : .18), .687, -d + .57, .02, .131, .042, '#ccccbe', 'metal')
  }
}

function clubDoor(k, quiet) {
  const { box, d, w } = k
  if (quiet) {
    box(0, 1.112, d - .043, 1.097, 2.224, .078, dark)
    box(0, 1.097, d - .087, 1.019, 2.175, .021, '#605b54', 'wood')
    box(.47, 1.064, d - .185, .142, .034, .079, '#dbd9d2', 'metal')
    return
  }
  // SFE's example has three fixed panels and a glazed door
  // on the viewer's right when looking out into the hall.
  const span = 2 * w - .37, bay = span / 4
  const x = -1.5 * bay
  glazing(k, 0, d, pi, span, .052, 2.6, 4, 'hall')
  box(x, 2.47, d - .154, bay, .219, .041, dark)
  box(x, .186, d - .154, bay, .264, .041, dark)
  for (const s of [-1,1]) box(x + s * (bay / 2 - .035), 1.31, d - .155, .084, 2.546, .052, dark)
  box(x + bay / 2 - .125, 1.064, d - .123, .22, .347, .147, dark)
  box(x + bay / 2 - .15, 1.064, d - .185, .142, .034, .079, '#dbd9d2', 'metal')
  box(x - bay / 2 + .24, 2.496, d - .201, .323, .063, .065, '#b2b1af', 'metal')
  return x
}

function club(k) {
  const { w, d, h, box } = k
  // A generic shared shell based on the SFE gallery. Leave the quiet
  // room clear rather than guessing at worship arrangements.
  const plaster = '#f8f8fb'
  box(0, h / 2, -d + .009, 2 * w, h, .016, plaster)
  box(0, .063, -d + .027, 2 * w, .126, .031, dark)
  box(0, h - .011, 0, 2 * w, .019, 2 * d, plaster)
  for (let z = .61 - d; z < d; z += .61) box(0, h - .023, z, w * 2, .009, .01, '#bdbdb8')
  for (let i = -3; i <= 3; i++) box(i * .61, h - .024, 0, .01, .01, d * 2, '#bdbdb8')
  for (const s of [-1,1]) {
    box(s * (w - .009), h / 2, 0, .016, h, 2 * d, plaster)
    for (let z = 1.525 - d; z < d - .305; z += 2.44)
      box(s * .915, h - .032, z, .589, .02, .588, '#fbfcff', 'light')
    box(s * .915, h - .032, 2.745 - d, .583, .02, .578, '#b8b7b2')
    for (let i = -6; i <= 6; i++)
      box(s * .915 + i * .042, h - .044, 2.745 - d, .015, .008, .548, '#828480')
  }
  const entry = clubDoor(k, d <= 3.2)
  const room = { ...carpet(k), customDoor: true }
  if (entry === undefined) return room
  // Keep the rear aisle clear in each variant. Table sizes and the
  // larger rooms' additional pairs are estimated from the same example.
  const rows = d > 4 ? 3 : 2
  for (let i = 0; i < rows; i++) {
    const z = (i - (rows - 1) / 2) * 2.48 - .47
    rollingTable(k, 0, z, 2.24, true)
    for (const s of [-1,1]) for (const t of [-1,1])
      shellChair(k, .537 * s, z + t * .61, t > 0 ? pi : 0, '#0cbbd6')
  }
  const threshold = d - .53, half = (2 * w - .37) / 8 - .05
  return {
    ...room,
    spawn: { x: entry, z: d - 1.2 },
    exitZone: [entry, threshold, half],
    leaveAt: ({x,z}) => z > threshold && Math.abs(x - entry) < half,
  }
}
