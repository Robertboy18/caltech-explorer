import { BoxGeometry, ExtrudeGeometry, Shape } from 'three'
import { painted } from '../../interiors/roomKit'
import { chair } from '../../interiors/roomFurniture'
import { glazing } from './hameetmanFixtures'

const ebony = '#211f22'
const brass = '#bb8b43'
const cream = '#f1e8d2'
const pi = Math.PI

// Rounded rim and a matching raised lid. The profile starts in front of
// the player at the keyboard, with its +y mapped to local -z.
function grand(k, x, z) {
  const f = k.fixture(x, z, 0)
  const rim = new Shape()
  rim.moveTo(-.755, 0)
  rim.lineTo(.755, 0)
  rim.lineTo(.755, .44)
  rim.bezierCurveTo(.755, .98, .26, .82, .18, 1.56)
  rim.bezierCurveTo(.12, 2.07, -.755, 2.08, -.755, 1.54)
  rim.closePath()
  function body(depth) {
    return new ExtrudeGeometry(rim, { depth, bevelEnabled: false, curveSegments: 10 }).rotateX(-pi / 2)
  }
  const lid = body(.035).translate(.755, 0, 0).rotateZ(.59).translate(-.755, 0, 0)
  k.profile('grand-rim', 'metal', body(.294))(x, .655, z, ebony)
  k.profile('grand-lid', 'metal', lid)(x, .962, z, ebony)
  f.solid(0, -.57, 1.53, 1.63)
  f.solid(-.285, -1.62, .943, .59)
  for (const [u, v] of [[-.65, -.14],[.65, -.14],[-.31, -1.65]]) {
    f.box(u, .385, v, .101, .61, .108, ebony)
    f.drum(u, .081, v, .138, .048, .138, brass, 'metal')
    f.drum(u, .042, v, .078, .073, .078, ebony, 'metal')
  }
  f.box(.464, 1.324, -.431, .028, .817, .028, brass, 'metal', 0, 0, .184)
  // Pedal lyre tucked under the keyboard, within its existing solid.
  f.box(0, .133, -.12, .262, .09, .099, ebony)
  for (const s of [-1, 1]) f.box(s * .101, .426, -.12, .047, .526, .059, ebony)
  for (const u of [-.073, 0, .073]) {
    f.box(u, .401, -.12, .009, .471, .009, brass, 'metal')
    f.box(u, .104, -.025, .031, .021, .183, brass, 'metal', 0, .143)
  }
  f.box(0, .688, .14, 1.52, .126, .28, ebony, 'metal')
  f.box(0, .97, -.321, 1.226, .039, .45, brass, 'metal')
  f.box(0, 1.117, -.099, .786, .337, .034, ebony, 'metal', 0, -.22)
  for (let i = 0; i < 52; i++) {
    const u = (i - 25.5) * .025
    f.box(u, .763, .119, .0236, .026, .232, cream)
    if (![1,4].includes(i % 7) && i < 51)
      f.box(u + .0125, .792, .071, .014, .036, .135, ebony)
  }
  f.solid(0, .72, .653, .353)
  f.rounded(0, .458, .72, .653, .09, .353, '#332b24', 'leather')
  for (const s of [-1,1])
    for (const t of [-1,1]) f.box(s * .265, .21, .72 + t * .12, .044, .42, .044, ebony)
  k.seats.push({ x, z: z + .72, y: 1.197, yaw: 0 })
}

function mallets(k, x, z) {
  const { box, drum, solid } = k.fixture(x, z, 0)
  solid(0, 0, 2.14, .821)
  for (const s of [-1,1]) {
    box(s * .99, .493, 0, .05, .86, .049, '#706e69', 'metal')
    box(s * .99, .086, 0, .061, .061, .81, '#797976', 'metal')
    for (const t of [-1,1]) box(s * .99, .037, t * .33, .062, .074, .079, ebony)
    box(0, .851, s * .286, 2.09, .067, .045, ebony)
  }
  for (let i = 0; i < 28; i++) {
    const u = (i - 13.5) * .071, length = .61 - .012 * i
    drum(u, .81 - length / 2, .13, .055, length, .055, '#bfa574', 'metal')
    box(u, .923, .13, .066, .039, .46 - i * .006, '#a19b91', 'metal')
    if (![2,6].includes(i % 7)) box(u + .035, .97, -.191, .066, .043, .39 - i * .006, '#ada799', 'metal')
  }
}

function stand(k, x, z, yaw) {
  const { box, drum, solid } = k.fixture(x, z, yaw)
  solid(0, 0, .42, .235)
  drum(0, .478, 0, .021, .893, .021, ebony)
  box(0, 1.042, 0, .541, .344, .022, ebony, 'matte', 0, -.442)
  box(0, .888, .098, .541, .019, .08, ebony)
  for (let i = 0; i < 3; i++) {
    const a = i * 2 * pi / 3
    box(.126 * Math.sin(a), .061, .126 * Math.cos(a), .023, .026, .286, ebony, 'matte', a, .362)
  }
}

function percussion(k) {
  for (const [x, color, diameter] of [[4.13, '#ae7a39', .82], [5.72, cream, 1.3]]) {
    const f = k.fixture(x, -5.82, -.43)
    const depth = diameter < 1 ? .09 : .63
    f.solid(0, 0, diameter + .14, .81)
    f.drum(0, 1, 0, diameter, depth, diameter, ebony, 'matte', 0, pi / 2)
    for (const s of [-1,1]) {
      f.drum(0, 1, (depth + .02) * s / 2, diameter - .065, .026, diameter - .065, color, 'matte', 0, pi / 2)
      const u = s * (diameter / 2 + .031)
      const height = diameter < 1 ? 1.62 : 1.14
      f.box(u, height / 2, 0, .038, height, .041, '#82796b', 'metal')
      if (diameter < 1) f.box(s * .163, 1.478, 0, .011, .257, .013, ebony)
      else f.box(u, 1, 0, .106, .027, .028, '#82796b', 'metal')
      f.box(u, .043, 0, .063, .07, .789, ebony)
    }
    if (diameter < 1) {
      f.box(0, 1.611, 0, diameter + .101, .039, .047, '#82796b', 'metal')
      f.oval(0, 1, .071, .307, .305, .075, '#6d4520')
    }
  }
}

export function frautschi(k) {
  const { w, d, h, box, drum } = k
  box(0, h - .07, 0, w * 2, .14, d * 2, '#252326')
  // Shallow, bowed rectangular reflectors in groups of four.
  const shield = new BoxGeometry(2.24, .054, 2.12, 8)
  const p = shield.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + .143 * p.getX(i) ** 2)
  shield.computeVertexNormals()
  const hang = k.profile('ceiling-reflector', 'matte', shield)
  for (let j = -2; j <= 2; j++) {
    const z = j * 3.12
    for (const x of [-4.27, -1.73, 1.73, 4.27]) {
      hang(x, h - .705, z, '#fff3dc')
      for (const s of [-1,1]) box(x + s * .66, h - .368, z, .008, .57, .008, '#cecac0')
    }
    for (const x of [-5.97, 0, 5.97]) {
      drum(x, h - .46, z, .014, .673, .014, '#aaaaa3')
      drum(x, h - 1.02, z, .234, .494, .234, '#e6d4b9')
      drum(x, h - 1.281, z, .213, .031, .213, '#fff4ca', 'light')
    }
  }
  // The instrument view shows tapered black hangings high on the side
  // walls. Keep their edges well above the playable floor.
  const hanging = new BoxGeometry(.925, 2.047, .122)
  const cloth = hanging.attributes.position
  for (let i = 0; i < cloth.count; i++) cloth.setX(i, cloth.getX(i) * (1 - .186 * cloth.getY(i)))
  hanging.computeVertexNormals()
  const hangCloth = k.profile('acoustic-cloth', 'matte', hanging)
  glazing(k, 2.08, -d, 0, 3.12, .5, 3.64, 3)
  box(-1.562, h / 2, -d + .099, 2.999, h, .19, '#f2eee8')
  box(4.737, 1.56, -d + .052, 1.29, 1.273, .081, '#bc9671', 'wood')
  for (const s of [-1,1]) {
    box(s * (w - .61), h - .53, 0, 1.2, 1.01, d * 2, '#252227')
    glazing(k, s * w, .45, -s * pi / 2, 1.395, .66, 5.12, 1)
    box(s * (w - .101), 3.831, .45, .085, .049, 1.395, ebony)
    for (const z of [-7.897, -1.317]) hangCloth(s * (w - .421), h - 2.05, z, '#15151b', -s * pi / 2)
    for (const z of [-6.6,-3.35,3.58,6.65]) {
      const f = k.fixture(s * w, z, -s * pi / 2)
      f.box(0, 1.23, .055, .804, 2.46, .09, '#ba885b', 'wood')
      f.box(0, 3.62, .065, .588, 2.23, .1, '#52616a', 'skylight')
      f.box(-1.37, 2.2, .124, 1.417, 3.74, .214, '#eae6dc', 'matte', -.087)
      f.box(0, h - .537, 1.224, 1.18, .54, .028, '#aaa598', 'metal')
      for (let j = -7; j <= 7; j++) f.box(j * .074, h - .537, 1.25, .028, .469, .032, '#6b655f')
    }
  }
  // Material and proportions of the flat black emergency door. Retain
  // the simulator's standard central exit location toward +z.
  box(0, 1.22, d - .059, 1.442, 2.44, .112, '#14121a')
  box(0, 1.182, d - .124, 1.342, 2.364, .044, '#30272c')
  box(0, .98, d - .175, 1.206, .05, .074, '#bfbab4', 'metal')
  box(-.485, 1.286, d - .154, .105, .5, .022, '#bfbab4', 'metal')
  k.panel(0, 2.68, d - .13, .624, .23, painted(256, 88, c => {
    c.fillStyle = '#cffad8'
    c.fillRect(0, 0, 256, 88)
    c.fillStyle = '#176339'
    c.font = 'bold 74px sans-serif'
    c.textAlign = 'center'
    c.fillText('EXIT', 128, 69)
  }), pi)
  grand(k, -4.2, -2.55)
  mallets(k, -.735, -4.87)
  percussion(k)
  for (let row = 0; row < 3; row++) {
    for (const s of [-1,1]) {
      for (let i = 0; i < 3 + row; i++) {
        const x = s * (1 + i * 1.093), z = -1.54 + 2.226 * row + .052 * x * x
        const yaw = -.139 * x
        chair(k, x, z, yaw, '#27262a')
        stand(k, x + Math.sin(yaw) * .674, z + Math.cos(yaw) * .674, yaw + pi)
      }
    }
  }
  return { customDoor: true }
}
