import { LatheGeometry, Vector2 } from 'three'
import { painted } from '../../interiors/roomKit'

const pi = Math.PI
const white = '#fcfaf0'

function hex(c, x, y, r, fill) {
  c.fillStyle = fill
  c.beginPath()
  for (let i = 0; i < 6; ++i) c.lineTo(x + r * Math.cos(i * pi / 3), y + r * Math.sin(i * pi / 3))
  c.fill()
}

// Pattern and furniture from the two Caltech Filming study-area views.
// The carpet and meeting room depth are fitted to the existing nook.
function floor(c) {
  c.fillStyle = '#cbca3a'
  c.fillRect(-4.6, -5.3, 4.64, 4.69)
  const colors = ['#504e56', '#82818a', '#64626a', '#9a979a', '#55525f']
  const r = .49, d = r * Math.sqrt(3)
  const ends = [[-1, 0], [-2, 1], [-1, 2], [-3, 2], [-2, 2], [-2, 1], [-2, 1], [-3, 1]]
  for (const [column, [start, end]] of ends.entries()) {
    for (let row = start; row <= end; row++) {
      const x = column * 1.5 * r - 1.76, z = (row + .5 * (column % 2)) * d
      hex(c, x, z, r + .004, colors[(column * 3 + row + 5) % 5])
      c.fillStyle = '#ffffff12'
      c.beginPath()
      c.moveTo(x - r, z)
      c.lineTo(x + r / 2, z - d / 2)
      c.lineTo(x + r, z)
      c.lineTo(x - r / 2, z + d / 2)
      c.fill()
    }
  }
}

function alcove(k) {
  const felt = painted(768, 576, c => {
    const base = c.createLinearGradient(0, 0, 0, 576)
    base.addColorStop(0, '#e5df12')
    base.addColorStop(.68, '#b9bd12')
    base.addColorStop(1, '#818526')
    c.fillStyle = base
    c.fillRect(0, 0, 768, 576)
    for (let col = -1; col < 11; col++) for (let row = 0; row < 7; row++) {
      const x = col * 81 + (row % 2 ? 53 : 12), y = row * 76 + 89
      hex(c, x, y, 69, row > 4 ? '#74780d' : '#858c10')
    }
    for (let col = -1; col < 11; col++) for (let row = 0; row < 7; row++) {
      const x = col * 81 + (row % 2 ? 53 : 12), y = row * 76 + 89
      hex(c, x, y, 19, '#505510')
      hex(c, x + 2, y + 3, 18, row > 4 ? '#c5c537' : '#dfdf27')
    }
  })
  k.panel(-2.28, 1.8, -k.d + .074, 4.56, 3.3, felt)
  k.panel(-k.w + .074, 1.8, -k.d + 2.35, 4.55, 3.3, felt, pi / 2)
  k.box(.04, 1.72, -k.d + .1, .12, 3.44, .22, white)
  k.box(-k.w + .09, 1.72, -.65, .2, 3.44, .17, white)
  k.box(-k.w + .09, .075, -.65, .205, .15, .18, '#978871')
}

function pad(k, x, z, width, yaw, count, color, extend = 0) {
  const { rounded, solid, box } = k.fixture(x, z, yaw)
  // The padded returns join in the inaccessible inside corner. Preserve
  // the seat spacing and the two original approach edges.
  const length = width + Math.abs(extend)
  solid(extend / 2, 0, length, .86, true, .92)
  box(extend / 2, .052, 0, length - .08, .104, .76, '#d5d2bd')
  rounded(extend / 2, .299, 0, length, .411, .85, color, 'upholstery')
  for (let i = 0; i < count; i++) {
    const u = (i - (count - 1) / 2) * (width / count)
    k.seats.push({ x: x + u * Math.cos(yaw), z: z - u * Math.sin(yaw), yaw: pi - yaw, y: 1.23 })
  }
}

function laptop(k, x, z, yaw) {
  const f = k.fixture(x, z, yaw)
  k.solid(x, z, .56, .56, false, 0, .683)
  k.contact(x, z, .39, .36, .16)
  f.rounded(0, .665, 0, .505, .036, .36, white)
  f.drum(0, .337, -.12, .032, .636, .032, white, 'metal')
  f.rounded(0, .015, .02, .324, .03, .35, white, 'metal')
}

function clubChair(k) {
  const x = -2.36, z = .33, yaw = 1.58
  const f = k.fixture(x, z, yaw)
  f.solid(0, 0, .49, .49, true, .97)
  // Roll a single padded shell up at the back. The slope fades toward
  // the base so the seat and steel cradle stay horizontal.
  const profile = [[0, .325], [.183, .325], [.251, .373], [.318, .565], [.328, .644],
    [.316, .661], [.272, .66], [.254, .639], [.206, .427], [0, .427]]
  const shell = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 28)
  const position = shell.attributes.position
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    if (y > .43) position.setY(i, y - .6 * position.getZ(i) * (y - .43) / .23)
  }
  shell.computeVertexNormals()
  k.profile('bucket', 'upholstery', shell)(x, 0, z, '#a09194', yaw)
  f.oval(0, .47, .005, .503, .114, .499, '#f28a13', 'upholstery')
  for (const turn of [-.73, .73]) {
    f.box(0, .01, 0, .66, .02, .02, white, 'metal', turn)
    for (const s of [-1, 1])
      f.box(.216 * s * Math.cos(turn), .177, -.216 * s * Math.sin(turn), .021, .398, .021,
        white, 'metal', turn, 0, .62 * s)
  }
  k.seats.push({ x, z, y: 1.19, yaw: pi - yaw })
}

function privacyFilm() {
  return painted(1024, 256, c => {
    for (let col = 0; col < 78; col++) for (let row = 0; row < 14; row++) {
      const x = 13.5 * col + 3, y = row * 17 + 13
      const center = 7 + 3.25 * Math.sin(col / 11)
      const r = 1 - Math.abs(row - center) / 5
      if (r <= .12) continue
      const a = (col + row) % 2 ? 1 : -1
      c.fillStyle = '#99e0eb'
      c.beginPath()
      c.moveTo(x + a * r * 8, y)
      c.lineTo(x - a * r * 6, y + r * 8)
      c.lineTo(x - a * r * 6, y - r * 8)
      c.fill()
    }
  })
}

// Bounded view beyond the partition. The public walking, seating and
// nameplate boundary stays at the glass.
function meetingRoom(k) {
  const { h, w, d } = k
  const { box, panel, rounded, drum } = k.fixture(w, 0, -pi / 2)
  const bay = 3.45, height = 2.94, depth = 3.65
  const trim = '#ecebe3', wall = '#d6e6e6'
  for (const s of [-1, 1]) {
    box(s * (d + bay) / 2, h / 2, 0, d - bay, h, .11, trim)
    box(s * (d + bay) / 2, .075, .07, d - bay, .15, .04, '#686a66')
    box(s * (bay + .05), height / 2, -depth / 2, .1, height, depth, wall)
    box(s * bay, height / 2, .03, .107, height, .12, trim)
  }
  box(0, (h + height) / 2, 0, 2 * bay, h - height, .16, trim)
  box(0, height + .05, -depth / 2, 2 * bay, .1, depth, wall)
  box(0, -.03, -depth / 2, 2 * bay, .06, depth, '#939497')
  box(0, height / 2, -depth - .05, 2 * bay, height, .1, '#aacecf')
  box(0, height / 2, 0, 2 * bay, height, .021, '#42c1d1', 'glass')
  panel(0, 1.387, .021, 2 * bay, 1.66, privacyFilm())
  box(-1.66, h / 2, -.03, .32, h, .278, trim)
  for (let i = -1; i <= 2; i++)
    box(-bay + 1.15 * (i + 3), height / 2, .01, .014, height, .038, '#83b4bb')
  box(0, .026, .01, bay * 2, .052, .061, '#677178')
  for (const s of [-1, 1]) {
    box(1.88 * s, 1.696, -depth + .014, 2.3, 1.4, .028, '#b6edee', 'light')
    box(1.88 * s, 1.696, -depth + .051, .055, 1.4, .061, '#4d6666')
    box(1.66 * s, height - .027, -2, 1.29, .051, .64, '#f4ffff', 'light')
    box(1.7 * s, .365, -1.95, .18, .73, .8, '#52696c', 'metal')
    for (const u of [-1.95, -.65, .65, 1.95]) {
      const z = -1.95 + s * .932
      rounded(u, .458, z, .5, .111, .48, '#425865', 'upholstery')
      rounded(u, .714, z + s * .252, .49, .46, .081, '#384c56', 'upholstery')
      drum(u, .233, z, .088, .42, .088, '#344045', 'metal')
      for (const a of [-.66, .66])
        box(u, .0465, z, .638, .093, .045, '#313d45', 'metal', a)
    }
  }
  rounded(0, .746, -1.95, 4.99, .073, 1.256, '#dddeda')
  drum(0, height - .124, -1.92, .064, .25, .064, '#3a3d41')
  box(0, height - .311, -1.92, .43, .156, .33, '#253538')
}

export function studyNook(k) {
  const { box, d, h } = k
  alcove(k)
  pad(k, -2.13, -4.73, 3.42, 0, 3, '#cfcb10', -.62)
  pad(k, -4.03, -2.62, 3.04, pi / 2, 3, '#cfcb10', .164)
  laptop(k, -3.25, -2.34, pi / 2)
  laptop(k, -1.52, -3.92, 0)
  for (let i = -1; i <= 1; i++) pad(k, 2.47, i * 1.07, 1.045, -pi / 2, 1, i ? '#097e93' : '#126e80')
  k.solid(1.4, .41, .75, .75, false, 0, .653)
  k.contact(1.4, .41, .66, .66, .13)
  k.drum(1.4, .63, .41, .75, .046, .75, white)
  k.drum(1.4, .32, .41, .051, .6, .051, white, 'metal')
  for (const a of [-pi / 4, pi / 4]) box(1.4, .021, .41, .736, .042, .061, white, 'metal', a)
  clubChair(k)
  meetingRoom(k)
  const sunset = painted(384, 256, c => {
    const g = c.createLinearGradient(0, 0, 37, 256)
    for (const [i, tint] of [[0, '#d6eff1'], [.38, '#f4f7e9'], [.7, '#f7da58'], [1, '#985229']])
      g.addColorStop(i, tint)
    c.fillStyle = g
    c.fillRect(0, 0, 384, 256)
  })
  k.panel(2.28, 1.506, -d + .075, 4.4, 2.95, sunset)
  for (let i = 0; i <= 3; i++) box(.105 + i * 1.46, 1.5, -d + .09, .032, 2.995, .04, '#aba89a')
  for (const x of [-2.76, 0, 2.76]) {
    box(x, h - .116, 0, .421, .234, d * 2, '#dedacf')
    for (const z of [-3.4, 0, 3.4]) {
      k.drum(x, h - .30, z, .025, .18, .025, '#605f59', 'metal')
      box(x, h - .39, z, .68, .05, .68, '#fffdef', 'light')
    }
  }
  return {
    spawn: { x: 0, z: 3.55, yaw: -.23 },
    paint: floor,
    // The lime and cool grey carpet tiles are matte. Only the warm
    // concrete, with more red than green, carries a polished reflection.
    floor: { glossy: 'texture2D(slab,coord).r > texture2D(slab,coord).g * 1.085' },
  }
}
