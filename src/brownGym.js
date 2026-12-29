import { Color, CylinderGeometry } from 'three'
import { painted } from './roomKit'
import { circle, sides } from './roomDetails'
import { beaver, exitLight } from './braunFinish'

// Scott Brown Gym, after the 2023–24 renovation. The room still uses
// its original, compressed bounds. The tall end of the climbing wall is
// on the right looking down the court from the simulator entrance.
const { PI, hypot, atan2, sin, cos } = Math
const iron = '#363336', orange = '#ce4d20', white = '#eeeae2'
const end = 12.9, cross = 7, standoff = 1.1, rim = .35

function vault({ w, h, d, box, profile }) {
  // Scale the B23 circular roof section to this room. The crown runs
  // across midcourt over the divider and the two projecting air grilles.
  const rise = d * 7.37 / 20.42, radius = (d * d + rise * rise) / (2 * rise)
  const top = z => h - .29 + Math.sqrt(radius ** 2 - z ** 2) - radius
  const dz = d / 8, dx = w / 5
  for (let j = -8; j < 8; j++) {
    const a = top(j * dz), b = top((j + 1) * dz)
    const z = (j + .5) * dz, y = (a + b) / 2
    box(0, y + .13, z, w * 2, .18, hypot(dz, b - a) + .06, '#95785a', 'wood',
      0, -atan2(b - a, dz))
    for (let i = 0; i < 10; i++) {
      const x = -w + (i + .5) * dx
      for (const s of sides)
        box(x, y - .09, z, hypot(dx, b - a, dz) + .05, .25, .097, iron, 'matte',
          -atan2(s * dz, dx), 0, atan2(s * (b - a), hypot(dx, dz)))
    }
  }
  // Attach each bell to a crossing in the lattice. A short, six-sided
  // shade keeps the denser rows within the old draw and triangle budgets.
  // The court and its reflection only see the sides and undersides.
  const bell = new CylinderGeometry(.105, .206, .29, 6)
  const topCap = bell.groups.find(g => g.materialIndex === 1)
  const indices = Array.from(bell.index.array)
  indices.splice(topCap.start, topCap.count)
  bell.clearGroups()
  bell.setIndex(indices)
  const shade = profile('bell', 'light', bell)
  const glow = new Color(6.9, 7.1, 7.5)
  for (let i = -4; i <= 4; i += 2)
    for (let j = -6; j <= 6; j += 2) {
      const x = i * dx, z = j * dz, y = top(z)
      box(x, y - .39, z, .045, .78, .045, iron)
      shade(x, y - .82, z, glow)
    }
  return top
}

function hoop({ box }, ceiling) {
  for (const s of sides) {
    if (ceiling)
      box(.59 * s, (ceiling + 3.96) / 2, -.03, .058, ceiling - 3.96, .057, iron)
    else {
      // Both wall brackets land on rails behind the board, clear of
      // the central glass. The end baskets hang from the lattice.
      const y = 3.47 + s * .408
      box(0, y, -.064, 1.83, .046, .069, iron)
      for (const u of sides)
        box(.74 * u, y, -(standoff + .04) / 2, .055, .06, standoff - .04, iron)
    }
    box(.91 * s, 3.47, 0, .054, 1.08, .075, iron)
    box(0, 3.47 + s * .53, 0, 1.87, .061, .075, iron)
  }
  box(0, 3.47, 0, 1.79, 1.04, .04, '#a7b8bd', 'glass')
  box(0, 3.05, .077, .14, .06, .14, orange)
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6
    box(.231 * cos(a), 3.05, rim + .231 * sin(a), .127, .035, .034, orange,
      'matte', -a - PI / 2)
    box(.192 * cos(a), 2.85, rim + .192 * sin(a), .012, .405, .012, white,
      'matte', -a, 0, -.19)
  }
}

function sideCourts(k) {
  const { w, box, fixture } = k
  const badge = beaver()
  for (const s of sides) {
    const angle = -s * PI / 2
    for (const z of [-cross, cross]) {
      hoop(fixture(s * (w - standoff), z, angle))
      const wall = fixture(s * w, z, angle)
      // Leave the narrow end clear for the folded mats at the climbing wall.
      wall.box(0, 1.18, .056, z < 0 ? 7.6 : 10.2, 1.57, .11, '#17161a')
      wall.panel(0, 1.18, .121, 1.75, 1.42, badge)
    }
    const g = fixture(s * w, 0, angle)
    g.box(0, 6.97, .65, 3.25, 3.26, 1.31, iron)
    for (let j = -7; j <= 7; j++)
      g.box(.219 * j, 6.97, 1.33, .084, 3.26, .11, '#916d51')
  }
  // The pale pipework only runs past the basket opposite the climbing wall.
  const trim = '#c8bcab'
  box(w - .092, 4.52, 7.87, .106, .119, 11.84, trim)
  box(w - .084, 6.5, 1.96, .106, 4.05, .119, trim)
  box(w - .092, 8.49, 1.76, .106, .119, .49, trim)
  for (const z of [3.78, 5.48, 8.56, 12.43])
    box(w - .082, 4.14, z, .164, .43, .34, '#efe6d8')
  // The Athletics photo shows the grey divider gathered tightly at
  // the wall. Its overhead track leaves both halves of the floor clear.
  box(0, 7.97, 0, w * 2, .075, .057, iron)
  for (let j = 0; j < 7; j++) {
    const x = w - .18 - j * .34, depth = j % 2 ? .43 : .51
    const top = j > 3 ? 7.95 : 5.34
    box(x, 1.55, 0, .34, 3.04, depth, j % 2 ? '#756e6b' : '#88807e')
    box(x, (top + 3.07) / 2, 0, .34, top - 3.07, depth, j % 2 ? '#d7d0c7' : '#ece4da')
  }
  k.solid(w - 1.2, 0, 2.4, .51)
}

function climbingWall(k, top) {
  const { w, d, box, panel } = k
  // Paint the small holds and seams into a single panel. Individual
  // routes and the distribution of holds are illustrative.
  const face = painted(256, 384, (c, width, height) => {
    c.fillStyle = '#a44528'
    c.fillRect(0, 0, width, height)
    c.fillStyle = '#51494a'
    c.fillRect(0, 0, 87, height)
    c.fillStyle = '#cc965c'
    c.fillRect(87, 0, 50, height)
    c.fillStyle = '#3f231e78'
    for (let y = 65; y < height; y += 64) c.fillRect(0, y, width, 1.5)
    const colors = ['#35323c', '#db985d', '#842929', '#8697a6', '#b5b884']
    for (let i = 0; i < 106; i++) {
      const x = 6 + k.random() * 244, y = 7 + k.random() * 355
      const r = 1.7 + k.random() * 3
      circle(c, x + 1, y + 2, r + .7, '#1c0c0985')
      circle(c, x, y, r, colors[i % colors.length])
    }
  })
  // Trim the upper corners to the vault. Keep the printed seams level.
  const z = -d + 2.58, full = 6.5
  const wall = panel(w - .055, full / 2, z, 3.04, full, face, -PI / 2)
  const { position, uv } = wall.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < 0) continue
    const height = top(z + position.getX(i)) - .25
    position.setY(i, height - full / 2)
    uv.setY(i, height / full)
  }
  box(w - .05, 1.54, -d + .53, .094, 3.08, 1.06, orange)
  for (let j = 0; j < 4; j++)
    box(w - .475, .746, -d + .52 + 1.025 * j, .223, 1.5, 1.014,
      j % 2 ? '#635f5d' : '#716d6a', 'matte', 0, 0, -.29)
  k.solid(w - .42, -d + 2.05, .84, 4.1)
}

// The Athletics photo of 2024-03-30 shows two double doors on the short
// climbing end and lower orange padding turning its corner. Door centers,
// sizes, insets, return extent and hold positions are estimates.
function climbingEnd({ w, d, box, fixture }) {
  for (const x of [3.1, 8]) {
    const door = fixture(x, -d, 0)
    door.box(0, 1.16, .058, 2.3, 2.32, .11, iron)
    for (const s of sides) {
      door.box(.552 * s, 1.13, .134, 1.08, 2.23, .063, orange)
      door.box(.552 * s, 1.58, .17, .2, .7, .02, '#1d252b')
      door.box(.552 * s, 1.03, .188, .96, .077, .072, iron)
    }
  }
  // Butt the return against the side wall's corner piece, clear of the door.
  const from = 9.25, to = w - .097
  box((from + to) / 2, 1.54, -d + .05, to - from, 3.08, .094, orange)
  for (let i = 0; i < 6; i++)
    box(from + .25 + i * .34, 1.8 + (i * 5 % 6) * .19, -d + .12, .11, .08, .06,
      i % 2 ? iron : '#db985d')
}

// The court has no windows, so its floor takes an even overhead light
// instead of the shared daylight from the sides. Reuse the filtered
// reflection for the soft edges of the overbright hanging lamps.
const finish = {
  roughness: .85,
  roughnessY: 1.26,
  dryDaylight: .12,
  light: `
    vec3 lit = base * vec3(.61,.62,.64) * (.8+.2*daylight);
    float reflection = .084 + .34*fresnel*fresnel;
    float lamp = max(0.,blur.b/15.-.57);
    // A little plank texture in the foreground, fading before it aliases.
    float grain = (1.-smoothstep(.0009,.003,fwidth(coord.x)))*sin(1210.*coord.x);
    lit += vec3(.95,.98,1.)*lamp*(.154+.22*fresnel+.045*grain);
  `,
}

function maple(c, { w, d, random }) {
  // The boards carry most of the darker tone, so the dry floor follows it.
  const wood = ['#b7a185', '#ab9579', '#c9b598', '#bba88b']
  const pitch = w / 120
  for (let i = 0; i < 240; i++)
    for (let j = -1; j < 13; j++) {
      c.fillStyle = wood[Math.floor(random() * wood.length)]
      c.fillRect(i * pitch - w, j * 2.5 - d + (i % 3) * .8, pitch - .002, 2.49)
    }
  const ring = (x, z, r, start = 0, span = 2 * PI) => {
    c.beginPath()
    c.arc(x, z, r, start, start + span)
    c.stroke()
  }
  const outline = (x, z, width, depth) => {
    c.beginPath()
    c.moveTo(x, z)
    c.lineTo(x + width, z)
    c.lineTo(x + width, z + depth)
    c.lineTo(x, z + depth)
    c.lineTo(x, z)
    c.stroke()
  }
  c.lineWidth = .052
  c.strokeStyle = '#28252a'
  outline(-7.55, -14, 15.1, 28)
  c.fillStyle = c.strokeStyle
  c.fillRect(-7.55, -.035, 15.1, .07)
  ring(0, 0, 1.83)
  for (const s of sides) {
    outline(-2.42, 14 * s, 4.84, -5.81 * s)
    ring(0, s * 8.19, 1.83)
    ring(0, s * (end - rim), 6.325, s > 0 ? PI : 0, PI)
    for (const x of [-6.325, 6.325]) c.fillRect(x - .031, 14 * s, .062, s * (end - rim - 14))
  }
  // Refinished maple retains its grain inside every key. Narrower
  // overlapping stripes mark the cross courts and smaller games.
  c.lineWidth = .044
  for (const z of [-cross, cross]) {
    c.strokeStyle = '#3b575d'
    outline(-10.87, z - 6.29, 21.74, 12.58)
    for (const s of sides) {
      c.strokeStyle = '#484542'
      outline(10.87 * s, z - 1.83, -5.2 * s, 3.66)
      ring(5.67 * s, z, 1.82)
      c.strokeStyle = '#b9522c'
      ring((w - standoff - rim) * s, z, 5.94, s * PI / 2, PI)
    }
    c.strokeStyle = '#4b685b'
    outline(-6.7, z - 3.05, 13.4, 6.1)
    outline(-1.98, z - 3.05, 3.96, 6.1)
  }
}

export function brown(k) {
  const top = vault(k)
  for (const s of sides)
    hoop(k.fixture(0, s * end, s > 0 ? PI : 0), top(end))
  sideCourts(k)
  climbingWall(k, top)
  climbingEnd(k)
  // Keep the existing return at +z and match Brown's orange door finish.
  const door = k.fixture(0, k.d, PI)
  door.box(0, 1.16, .054, 2.3, 2.32, .11, iron)
  for (const s of sides) {
    door.box(.552 * s, 1.13, .13, 1.08, 2.23, .063, orange)
    door.box(.552 * s, 1.03, .184, .96, .077, .072, iron)
  }
  door.panel(0, 2.55, .09, .58, .253, exitLight())
  return {
    customDoor: true,
    spawn: { x: -2.9, z: 11.52, yaw: .21, pitch: .16 },
    paint: c => maple(c, k),
    floor: finish,
  }
}
