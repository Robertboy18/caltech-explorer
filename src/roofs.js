import { occupied } from './geo'

// The large mechanical runs, glazed monitors and terraces are expressed in
// campus metres. The intervals within each run are artistic estimates.
const runs = {
  // x,z,length,depth,orientation along z
  '018': [
    [-209, -319, 38, 3, true],
    [-193, -322, 27, 4, true],
    [-160, -300, 28, 4],
    [-159, -288, 26, 5],
  ],
  '020': [
    [-99, -54, 21, 5, true],
    [-109, -41, 12, 3],
  ],
  '021': [
    [-201, 160, 16, 5, true],
    [-184, 171, 11, 4],
  ],
  '024': [[-157, 144, 24, 3, true]],
  '027': [
    [-188, 69, 32, 4],
    [-134, 69, 35, 3],
  ],
  '029': [
    [-184, 18, 31, 5],
    [-137, 18, 20, 4],
  ],
  '030': [[-104, 35, 25, 5, true]],
  '031': [[-56, 32, 18, 3, true]],
  '033E': [[-56, 147, 22, 3, true]],
  '033W': [[-98, 148, 21, 4, true]],
  '036': [
    [1, 163, 18, 6],
    [20, 172, 14, 4, true],
  ],
  '037': [[-9, 142, 18, 4, true]],
  '040': [
    [-5, 24, 17, 3],
    [12, 49, 11, 4],
  ],
  '041': [[74, 11, 33, 4]],
  '044': [
    [68, 59, 38, 4],
    [94, 66, 9, 3, true],
  ],
  '045': [[71, 118, 38, 4]],
  '046': [[55, 135, 15, 4]],
  '047': [
    [76, 166, 44, 4],
    [104, 170, 11, 4],
  ],
  '049': [[125, 147, 32, 4, true]],
  '072': [
    [-148, -93, 20, 4, true],
  ],
  '074': [
    [-131, -190, 29, 3],
    [-131, -140, 30, 3],
  ],
  '076': [
    [-60, -90, 40, 7, true],
    [-61, -53, 16, 5, true],
  ],
  '077': [[8, -113, 11, 4]],
  '078': [
    [46, -90, 24, 4, true],
    [47, -48, 14, 4, true],
  ],
  '079': [[102, -55, 23, 4, true]],
  '081': [
    [107, -89, 20, 4],
    [100, -114, 11, 3, true],
  ],
  '095': [
    [96, -187, 19, 5],
    [104, -143, 18, 4],
  ],
  '096': [
    [-191, -224, 31, 5],
    [-182, -241, 27, 4],
  ],
}
const rim = '#dcd9cf',
  channel = '#828581',
  duct = '#b1b6b4',
  vent = '#404744'

// Approximate solar canopy limits and pitches from LA B23 roof sections.
// Leave the exposed deck and the two west-side ramp openings uncovered.
const canopies = {
  '066': [[248.4, 272.9, -232.65, -159.95]],
  '123': [
    [-287.6, -268.65, -284, -206],
    [-307.45, -287.6, -230.5, -206],
  ],
  '124': [
    [-289.5, -267.25, -127.4, -57.6],
    [-304.7, -289.5, -127.4, -120],
    [-304.7, -289.5, -82, -57.6],
  ],
}
function solarGarage(b, code, deck) {
  const spine = code === '123' ? -287.6 : -286
  for (const [left, right, north, south] of canopies[code]) {
    const cols = Math.round((right-left)/3.3), rows = Math.round((south-north)/4.9)
    const w = (right-left)/cols, d = (south-north)/rows
    for (let i = 0; i < cols; i++) {
      const x = left + (i+.5)*w
      const pitch = code === '066' || x < spine ? .031 : -.031
      const h = 2.87 + (code === '066' ? (x-260)*pitch : .31 - Math.abs(x-spine)*.031)
      const y = deck + h
      for (let j = 0; j < rows; j++) {
        const z = north + (j+.5)*d
        b.box(x, y, z, w-.068, .124, d-.083, '#293e52', 0, pitch)
        b.box(x, y+.076, z, .029, .038, d-.08, '#83919a', 0, pitch)
        b.box(x, y-.13, z+d/2, w, .14, .083, duct, 0, pitch)
        if (i % 2 === 0 || i === cols-1)
          b.box(x, deck+h/2-.05, z, .164, h-.1, .164, channel)
        // Short diagonal braces from the exposed edge columns to the rails.
        if (!i || i === cols-1) {
          const run = d*.44, rise = 1.08
          for (const s of [-1, 1])
            b.box(x, y-.18-rise/2, z+s*run/2, .08, .08, Math.hypot(run,rise),
              duct, 0, 0, -s*Math.atan2(rise,run))
        }
      }
      b.box(x, y-.12, (north+south)/2, .15, .15, south-north, duct)
    }
  }
}
export function equipment(b, o) {
  const {
    bounds: [l, t, r, d],
    code,
    base,
    h,
  } = o
  const y = base + h
  if (code === '093') return mooreDish(b, 75.57, y, -236.42)
  // Low racks on South Mudd and Keith Spalding, leaving the vents clear.
  // Centres and row lengths estimated from Esri World Imagery.
  if (code === '021' || code === '006') {
    const banks =
      code === '021'
        ? [
            [-195, 179, 42, 2],
            [-210, 174, 12, 4],
            [-179, 171, 9, 3],
            [-188, 168, 9, 3],
          ]
        : [
            [-210, 226, 8, 5],
            [-206, 242, 17, 4],
            [-191, 228, 15, 5],
            [-195, 234, 24, 4],
            [-192, 238, 10, 2],
            [-172, 242, 16, 4],
            [-166, 233, 6, 12],
            [-162.7, 226, 3, 4],
          ]
    for (const [x, z, w, n] of banks) {
      for (let j = 0; j < n; j++) {
        const v = z + (j - (n - 1) / 2) * 1.13
        for (let a = x - w / 2 + 0.84; a < x + w / 2 - 0.76; a += 1.68) {
          if (
            ![-0.85, 0.85].every((dx) =>
              [-0.57, 0.57].every((dz) => occupied([o], a + dx, v + dz)),
            )
          )
            continue
          b.box(a, y + 0.23, v, 1.68, 0.09, 1.1, '#b7bdb9')
          b.box(a, y + 0.35, v, 1.61, 0.055, 1.04, '#384b57', 0, 0, 0.12)
        }
      }
    }
    if (code === '006') return
  }
  if (code === '001' || code === '003' || o.cat) return
  if (canopies[code]) return solarGarage(b, code, y)
  if (code === '018') {
    const frames = [
      [-199.6, -295, 6, 6],
      [-184, -287, 9, 4],
    ]
    for (const [x, z, w, h] of frames) {
      b.box(x, y + 1.1, z, w + 0.52, 1.34, h + 0.52, rim)
      b.box(x, y + 1.83, z, w, 0.16, h, '#638891')
      for (let i = 0; i <= w; i += 1.5)
        b.box(x - w / 2 + i, y + 1.93, z, 0.066, 0.093, h, channel)
    }
  }
  const stations = runs[code] || []
  if (!stations.length && r - l > 14 && d - t > 13) {
    const along = d - t > r - l
    const D = along ? d - t : r - l
    for (const offset of [0, 0.26, -0.26]) {
      const x = (r + l) / 2 + offset * (r - l),
        z = (d + t) / 2 + offset * (d - t)
      if (occupied([o], x, z)) {
        stations.push([x, z, Math.min(16, D * 0.5), 3.3, along])
        break
      }
    }
  }
  for (const [x, z, len, w, along] of stations) {
    // Keep vents on the roof even when the printed outline has a courtyard.
    const pt = (a, c) => (along ? [x + c, z + a] : [x + a, z + c])
    const fit = (a, c, W, D) =>
      [-1, 1].every((i) =>
        [-1, 1].every((j) =>
          occupied([o], ...pt(a + i * W * 0.5, c + j * D * 0.5)),
        ),
      )
    const box = (u, v, s, L, H, D, color) => {
      const [X, Z] = pt(u, s)
      b.box(
        X,
        y + v + (code === '018' ? 0.78 : 0),
        Z,
        along ? D : L,
        H,
        along ? L : D,
        color,
      )
    }
    const n = Math.ceil(len / 6.5),
      m = len / n
    const variant = Math.floor(Math.abs(x * 0.71 + z * 1.37))
    for (let j = 0; j < n; j++) {
      const a = (j + 0.5) * m - len * 0.5
      if (!fit(a, 0, m, w)) continue
      box(a, 0.13, 0, m - 0.04, 0.26, w + 0.18, channel)
      if ((j + variant) % 4 === 1) {
        box(a, 0.76, 0, m - 0.56, 1.48, w - 0.18, '#9e9b8d')
        box(a, 1.53, 0, m - 0.21, 0.14, w + 0.06, rim)
        for (let k = 0; k < 6; k++)
          box(a, 0.61 + k * 0.13, w / 2 - 0.07, m * 0.68, 0.051, 0.09, channel)
        continue
      }
      if ((j + variant) % 4 === 2) {
        box(a, 0.51, -w * 0.23, m, 0.77, w * 0.38, duct)
        box(a, 0.92, -w * 0.23, m, 0.08, w * 0.39, rim)
        box(a + 0.24, 0.51, 0.21, 0.85, 0.77, w * 0.68, duct)
        for (let i = 0; i < 5; i++)
          box(
            a - m * 0.42 + i * m * 0.2,
            0.994,
            -w * 0.23,
            0.055,
            0.043,
            w * 0.4,
            channel,
          )
        continue
      }
      box(a, 0.64, -0.42, m - 0.53, 1.15, w - 1.15, duct)
      box(a, 1.23, -0.42, m - 0.43, 0.098, w - 1.05, rim)
      for (let i of [-1, 1]) {
        const [X, Z] = pt(a + i * m * 0.21, -0.42)
        const R = Math.min(0.86, m * 0.162, (w - 1.19) * 0.42)
        const Y = y + 1.29 + (code === '018' ? 0.78 : 0)
        b.cyl(X, Y, Z, R, 0.105, channel)
        b.cyl(X, Y + 0.065, Z, R * 0.86, 0.055, vent)
        b.cyl(X, Y + 0.103, Z, R * 0.22, 0.04, duct)
        for (let k of [-1, 0, 1])
          box(
            a + i * m * 0.21,
            1.395,
            -0.42 + k * R * 0.41,
            1.45 * R,
            0.018,
            0.052,
            channel,
          )
      }
      for (let i of [-1, 1])
        box(a, 0.63, w * 0.5 + 0.31 * i, m, 0.29, 0.38, duct)
      for (let k = 0; k < 3; k++)
        box(a + m * (k / 3 - 0.4), 0.78, w * 0.5, 0.085, 0.071, 1.22, channel)
      for (let k = 0; k < 5; k++)
        box(
          a,
          0.49 + 0.111 * k,
          -w * 0.5 + 0.143,
          m - 0.92,
          0.056,
          0.054,
          channel,
        )
    }
  }
}

// Long roof gutters and metal flashing run around each individual courtyard.
export function parapet(b, x, z, X, Z, y) {
  const len = Math.hypot(X - x, Z - z)
  if (len < 1.1) return
  const ang = Math.atan2(z - Z, X - x)
  b.box(
    (X + x) / 2,
    y + 0.19,
    (Z + z) / 2,
    len + 0.045,
    0.42,
    0.224,
    '#bdb5a7',
    ang,
  )
  b.box(
    (X + x) / 2,
    y + 0.418,
    (Z + z) / 2,
    len + 0.078,
    0.068,
    0.303,
    '#ebe8df',
    ang,
  )
}

// Moore Laboratory. Six-metre aperture, mount and feed estimated from the photo.
function mooreDish(b, x, y, z) {
  const white = '#f5f5ef', steel = '#c0c6cb'
  const point = (a, r, h) => [x+r*Math.cos(a), y+h, z+r*Math.sin(a)]
  function strut(a, r, h, R, H, size) {
    b.box(...point(a,(r+R)/2,(h+H)/2), Math.hypot(R-r,H-h),size,size,
      white,-a,Math.atan2(H-h,R-r))
  }
  b.box(x,y+.14,z,2.5,.28,2.5,channel)
  b.cyl(x,y+.65,z,.65,.78,steel)
  b.cyl(x,y+1.05,z,.87,.18,channel)
  b.cyl(x,y+1.35,z,.71,.44,white)
  for (let i=0;i<12;i++) {
    const a=i*Math.PI/6
    strut(a,.62,1.15,2.91,2.57,.095)
    if (i%4===0) strut(a,2.96,2.68,0,4.27,.072)
  }
  // Revolve the parabolic shell, rolled rim and flared feed horn.
  const profile = [[0,1.54]]
  for(let i=1;i<=12;i++) profile.push([i/4,1.54+1.06*(i/12)**2])
  profile.push([3,2.69])
  for(let i=11;i>=0;i--) profile.push([i/4,1.63+1.06*(i/12)**2])
  function revolve(points, color) {
    for(let i=0;i<64;i++) {
      const a=i*Math.PI/32, next=(i+1)*Math.PI/32
      for(let j=1;j<points.length;j++) {
        const p=points[j-1], q=points[j]
        b.quad(point(a,...p),point(a,...q),point(next,...q),point(next,...p),color)
      }
    }
  }
  revolve(profile,white)
  revolve([[0,3.68],[.37,3.68],[.17,3.84],[.09,4.02],[0,4.02]],steel)
  b.cyl(x,y+4.14,z,.09,.29,channel)
  b.cyl(x,y+4.26,z,.16,.07,white)
}
