import { westWalk } from './hameetmanWalk'

// West stair on the way to Fairchild. Goodale's elevation sets the
// proportions, Pankow and the northbound walk control the finish. The
// interior flights are visible through the screen, not a mapped route.
const skin = '#f8f7f2', iron = '#292929', bronze = '#45413a'
const clearGlass = '#92babc'
const north = 45.29, south = 53.39, opening = 50.935

export function westStair(b, base, clear, ground) {
  const floor = ground?.(113.7, 52) ?? base - .31
  const top = base + 9 - floor, head = top - .45
  const box = (x, y, z, ...rest) => b.box(x, floor + y, z, ...rest)
  const point = (x, y, z) => [x, floor + y, z]
  const glass = (z1, z2, bottom, upper, x = 114.035) => clear?.quad(
    point(x, bottom, z1), point(x, bottom, z2),
    point(x, upper, z2), point(x, upper, z1), clearGlass,
  )
  const run = south - north
  // Leave genuine depth behind the grill. The outer faces meet the
  // modeled corners of the stair tower and existing roof trim.
  for (const [z, d] of [[45.11, .36], [53.59, .4]])
    box(114.75, (top - .5) / 2, z, 1.89, top + .5, d, skin)
  box(114.75, head + .225, 49.34, 1.89, .45, run, skin)
  box(114.73, top + .06, 49.36, 1.93, .12, 8.95, '#bcb9ae')
  const lobby = b.count
  box(114.9, -.11, 49.34, 1.68, .25, run, '#aaa08b')
  box(115.61, 2.19, 49.34, .14, 4.38, run, '#857969')
  box(115.61, (head+4.38)/2, 49.34, .14, head-4.38, run, '#807668')
  b.uplight?.(lobby, (x,y,z) => {
    const h = y - floor
    if (h < .2) return z > 50 ? .25 : .038
    return (.125 + .118 * Math.max(0,1-Math.abs(h-4.4)/4.4)) * (z < 48 ? 1 : .68)
  })
  const warm = b.count
  box(115.206, 4.45, 47.699, .665, .19, 4.81, '#383632')
  box(114.833, 4.45, 51.747, 1.414, .19, 3.284, '#383632')
  box(115.04, 2.67, 51.96, 1.1, .16, 2.81, '#565149')
  // Keep the risers silhouetted against the warmer return. A short
  // threshold and a second plane of trim give the door a visible reveal.
  box(115.52, .223, 51.96, .07, .446, 2.68, '#998974')
  b.uplight?.(warm, (x, y) => .09 + .061 * Math.max(0, x - 114) + .036 * Math.sin(y - floor))
  box(115.52, 1.473, 51.96, .07, 2.054, 2.68, '#405253')
  const door = b.count
  for (const side of [-1,1]) {
    box(115.33, 1.28, 52.155 + side * .746, .23, 2.46, .112, '#827266')
    box(114.84, 1.246, 52.155 + side * 1.107, 1.33, 2.4, .094, '#a39170')
  }
  box(115.35, 2.238, 52.155, .24, .174, 1.44, '#575042')
  b.uplight?.(door, (_, y) => .023 + .035 * (y - floor))
  for (const side of [-1,1]) {
    box(115.392, 1.03, 52.155 + side*.372, .046, .047, .702, bronze)
    box(115.396, .46, 52.155 + side*.372, .046, .043, .702, iron)
  }
  box(115.367, 1.21, 52.155, .16, 2.36, .043, iron)
  box(115.01, 2.51, 52.155, .53, .036, .063, '#fff8cf')
  const stair = b.count
  // Two opposing strings, intermediate return and dark handrails.
  for (const [bottom, rise, x] of [[.04, 2.14, 115.18], [4.36, -2.18, 114.51]]) {
    const pitch = Math.atan2(rise, 3.78)
    for (const [offset, width, h, color] of [[0, .58, .18, '#342f29'], [.98, .05, .052, iron]])
      box(offset ? x - .236 : x, bottom + rise / 2 + offset, 48.215, width, h, Math.hypot(3.78, rise), color, 0, 0, pitch)
    b.fine?.(() => {
      for (let i = 0; i < 12; i++) {
        const t = (i + .5) / 12
        box(x, bottom + rise * t + .091, 50.105 - t * 3.78, .632, .061, .326, '#786a55')
        if (i % 3 === 0) box(x - .236, bottom + rise * t + .535, 50.105 - t * 3.78, .031, .94, .033, iron)
      }
    })
  }
  box(114.85, 2.13, 45.84, 1.31, .18, 1.07, iron)
  b.uplight?.(stair, (x, y) => .018 + .013 * Math.sin(y - floor))
  // The three stair pendants are silhouettes at the upper landing.
  for (const [x, y, z] of [[114.88, 6.18, 48.17], [115.16, 7.1, 48.47], [114.87, 6.62, 49.03]]) {
    box(x, (head+y)/2, z, .031, head-y, .031, iron)
    if (b.cyl) b.cyl(x, y + floor, z, .213, .166, '#ffe0a4')
    else box(x, y, z, .345, .166, .345, '#ffe0a4')
  }

  glass(north, south, 3.06, head)
  glass(north, opening, .04, 3.06)
  for (const y of [3.06, 4.97, 7.64]) box(114.09, y, 49.34, .092, .054, run, bronze)
  for (let i = 1; i < 8; i++) {
    const z = north + i * run / 8
    const sill = z >= opening ? 3.06 : 0
    box(114.09, (head+sill)/2, z, .092, head-sill, .043, bronze)
  }
  // Pankow's frontal view resolves roughly 38 blades. At an oblique
  // angle they screen the glass without a second opaque wall.
  for (let i = 0; i < 38; i++) {
    const z = north + (i + .5) * run / 38
    const sill = z < opening ? .015 : 3.08
    box(113.91, (head+sill)/2, z, .172, head-sill, .041, iron)
  }
  b.contacts?.box(113.91,49.34,.19,run,0,floor-.14,base+9)
  // Two pull bars, the kick plates and the low, divided hood.
  glass(opening, south, 2.45, 3.05, 114.118)
  // Narrow metal reveals between the sidelights and inset door frame.
  for (const [a, b] of [[opening, 51.08], [53.23, south]])
    box(114.074, 1.23, (a + b) / 2, .102, 2.46, b - a, bronze)
  for (const z of [51.08, 52.155, 53.23]) box(114.103, 1.23, z, .09, 2.46, .066, bronze)
  for (const side of [-1, 1]) {
    const z = 52.155 + side * .5375
    glass(z - .512, z + .512, .17, 2.37, 114.105)
    for (const [y, height] of [[.095, .17], [2.41, .102]]) box(114.1, y, z, .102, height, 1.02, bronze)
    box(114.15, 1.03, z, .055, .04, 1.03, '#baa77e')
    box(114.032, 1.03, 52.155 + side * .105, .034, .361, .165, iron)
    box(114.004, 1.03, 52.155 + side * .115, .038, .31, .035, '#bfbbb4')
    for (const y of [.895, 1.165])
      box(114.073, y, 52.155 + side * .115, .141, .027, .027, '#9b9a96')
  }
  box(114.09, 2.466, 52.16, .11, .08, 2.47, bronze)
  box(113.77, 1.34, 53.59, .066, .195, .175, iron)
  box(113.693, 3.93, 53.48, .225, .109, .105, bronze)
  box(113.575, 3.91, 53.48, .04, .082, .085, '#f9f3da')
  const hood = [50.68, 51.64, 52.6, 53.56]
  const post = (x,z) => point(x, 3.025, z)
  for (const z of hood) box(113.26, 3.026, z, 1.59, .081, .043, iron)
  for (let i = 1; i < hood.length; i++) {
    const l = hood[i-1], r = hood[i]
    clear?.quad(post(112.48,l),post(112.48,r),post(114.04,r),post(114.04,l),clearGlass)
  }
  box(112.473, 3.026, 52.12, .044, .093, 2.96, iron)
  b.contacts?.box(113.26,52.12,1.6,2.96,0,floor+2.971,floor+3.077)
  guard(b, box, floor)
  if (ground) {
    parking(b, ground)
    westWalk(b, ground)
  }
}

// Guard on the south side of the entrance. The scan drops more than
// three metres behind this line. Keep the service well closed to players.
function guard(b, box, floor) {
  const x = 112.4, length = 8.2, width = 3.29, start = 53.8, end = start + length
  const z = (start + end) / 2
  box(x, .015, z, .183, .355, length, '#ded9cf')
  box(x + width / 2, .015, end, width, .355, .183, '#ded9cf')
  box(x + .66, .015, start, 1.32, .355, .183, '#ded9cf')
  for (let i = 0; i <= 6; i++) {
    box(x, .637, start + i * length / 6, .047, .93, .053, iron)
    if (i < 2) box(x + (i + 1) * width / 2, .637, end, .047, .93, .053, iron)
  }
  for (let i = 0; i < 8; i++) {
    const y = .26 + i * .12, h = i === 7 ? .051 : .021
    box(x, y, z, .037, h, length, iron)
    box(x + width / 2, y, end, width, h, .037, iron)
    box(x + .66, y, start, 1.32, h, .037, iron)
  }
  // The upper section of the descending inside handrail is all that is
  // visible above grade from the path.
  box(112.75, .654, 56.21, .052, .052, 1.42, iron, 0, 0, .677)
  box(112.75, .107, 56.89, .052, .052, .42, iron, 0, 0, .677)
  box(112.75, 1.10, 54.78, .052, .052, 1.77, iron)
  b.contacts?.box(x + width / 2, z, width + .18, length + .18, 0, floor - .31, floor + 1.14)
}

// Dark cycle stands on the hardscape just north of bed 669. The walk
// establishes the orientation, not a survey of the number or pitch.
function parking(b, ground) {
  const corner = (x,z) => [x,ground(x,z)+.028,z]
  const edge = [[41,108.92],[42,108.61],[43.5,108.07],[45,107.68],[46.44,107.5],[48.29,107.5]]
  for (let i=1; i<edge.length; i++) {
    const [n,u]=edge[i-1], [s,v]=edge[i]
    b.quad(corner(u,n),corner(v,s),corner(111.38,s),corner(111.38,n),'#686868')
  }
  const x = 110.28
  for (let i = 0; i < 8; i++) {
    const z = 41.51 + i * .881, y = ground(x,z)
    for (const side of [-1,1]) {
      b.box(x + side*.507, y+.385, z, .047,.795,.05,iron)
      b.box(x + side*.476, y+.815, z, .048,.114,.05,iron,0,side*.744)
    }
    b.box(x,y+.853,z,.902,.05,.05,iron)
    b.contacts?.box(x,z,1.063,.052,0,y,y+.88)
  }
  const u=110.83, v=49.02, h=ground(u,v)
  for (const [dy,rise,tint] of [[.396,.94,bronze],[.938,.154,'#fff3d4'],[1.047,.075,iron]]) {
    if (b.cyl) b.cyl(u,h+dy,v,.082,rise,tint)
    else b.box(u,h+dy,v,.149,rise,.149,tint)
  }
  b.contacts?.box(u,v,.164,.164,0,h-.1,h+1.089)
}
