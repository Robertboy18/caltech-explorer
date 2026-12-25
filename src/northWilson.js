// West side of Wilson opposite Chen. Extents and wall returns come from the
// Facilities polygons. Sills, overhangs, pitches and steps are estimates from
// the November 2026 street views linked in docs/exteriors.md.
const ink = '#302f2e', glass = '#374449', cream = '#f2e8d0'
const cedar = '#755e49', sage = '#546354', slate = '#433f3c'
const stone = '#d5c9b6'

export function northWilsonPlan(o, ground) {
  const [, , east] = o.bounds
  // Detached sheds share the street building's number.
  if (east < -277) return
  if (o.code === '432' || o.code === '433') {
    o.wilson = 'court'
    o.base = ground(east, o.code === '432' ? -338.2 : -332.6)
    o.h = 3.65
  } else if (o.code === '434') {
    o.wilson = 'apartments'
    o.h = 5.86
  } else if (o.code === '122') {
    o.wilson = 'bungalow'
    o.base = ground(-271.5, -293.86)
    o.h = 3.38
  } else return
  // The bungalow gets two explicit gables above its ceiling.
  o.flatRoof = true
  o.top = o.base + o.h + (o.wilson === 'bungalow' ? 2.54 : .23)
}

// Wall-local coordinates follow the mapped edges, including the courtyard
// behind 307. Group the lights within one continuous frame and sill.
function sash(box, u, y, width, height, lights, frame = ink, rows = 2) {
  box(u, y, width + .14, height + .14, .044, .12, frame)
  box(u, y, width, height, .112, .034, glass)
  for (let i = 1; i < lights; i++)
    box(u + width * (i / lights - .5), y, .052, height, .141, .043, frame)
  for (let i = 1; i < rows; i++)
    box(u, y + height * (i / rows - .5), width, .039, .141, .043, frame)
  box(u, y - height / 2 - .075, width + .2, .064, .101, .24, frame)
}

function flight(b, x, y, z, width, count) {
  for (let i = 0; i < count; i++) {
    const top = y + (count - i) * .15
    b.tread(x + (i + .5) * .31, top - .48, z, .312, .96, width, stone)
    b.box(x + (i + 1) * .31, top - .025, z, .044, .05, width, '#e8dcc9')
  }
}

function courtEntry(b, o) {
  // Mirror the two porches across the narrow garden. Doors turn into
  // the returns, with a tall casement at the back of each landing.
  const s = o.code === '432' ? 1 : -1
  const x = o.bounds[2], y = o.base, z = s === 1 ? -338.18 : -332.58
  const cheek = s === 1 ? -339.62 : -331.04
  flight(b, x, y, z, 1.34, 5)
  b.tread((x - 266.63) / 2, y + .18, z, x + 266.63, 1.14, 2.36, stone)
  b.box(x - .64, y + 1.79, cheek + s * .057, 1.04, 2.12, .13, ink)
  b.box(x - .64, y + 1.77, cheek + s * .13, .91, 2.04, .036, '#594439')
  b.box(x - .64, y + 2.17, cheek + s * .16, .67, .94, .035, glass)
  // Curved stucco wing wall below the sloping clay tile cap.
  function curve(i, side, foot = false) {
    const a = Math.PI * i / 24
    return [x + side * .105, y + (foot ? -.16 : 3.06 - 1.56 * Math.sin(a)),
      cheek + s * .73 * (1 - Math.cos(a))]
  }
  for (let i = 0; i < 12; i++) {
    for (const side of [-1, 1])
      b.quad(curve(i, side, true), curve(i + 1, side, true), curve(i + 1, side),
        curve(i, side), cream)
    b.quad(curve(i, -1), curve(i, 1), curve(i + 1, 1), curve(i + 1, -1), cream)
  }
  b.quad(curve(12, -1, true), curve(12, 1, true), curve(12, 1), curve(12, -1), cream)
  b.contacts.box(x, cheek + s * .36, .21, .73, 0, y, y + 2.95)
  b.box(x - .57, y + .65, z + s * .98, 1.55, 1.82, .18, cream)
  b.contacts.box(x - .57, z + s * .98, 1.55, .18, 0, y, y + 1.56)
  for (let i = 0; i < 4; i++)
    b.box(x - .62, y + 3.52 - i * .174, cheek + s * (i * .38 - .21),
      1.87, .107, .47, i % 2 ? '#a65b41' : '#b6684b', 0, 0, s * .43)
  b.contacts.box(x - .62, cheek + s * .35, 1.87, 1.6, 0, y + 2.86, y + 3.69)
}

function courtWall(b, o, i, len, box) {
  const north = o.code === '432'
  box(len / 2, o.h + .027, len + .045, .14, 0, .14, cream)
  const front = i === (north ? 2 : 3), landing = i === (north ? 0 : 5)
  if (front || landing) {
    const u = len / 2
    sash(box, u, 2.05, landing ? .53 : 1.84, 1.22, landing ? 1 : 3, ink, north ? 2 : 4)
    for (const a of [-1, 1]) for (const c of [-1, 1])
      box(u + a * .062, 3.2 + c * .06, .095, .088, .018, .054, '#695f50')
    if (front) courtEntry(b, o)
  } else if (len > 3) {
    const n = Math.round(len / 3.6)
    for (let j = 0; j < n; j++)
      sash(box, (j + .5) * len / n, 2.04, 1.42, 1.18, 2, ink, north ? 2 : 4)
  }
}

function apartmentWall(b, o, i, len, box) {
  // Low, wide eaves. The Wilson elevation is all windows, with access
  // via the south court between the two wings.
  const extension = i === 6 ? 0 : [5, 7].includes(i) ? .74 : 1.48
  const shift = i === 5 ? -.37 : i === 7 ? .37 : 0
  box(len / 2 + shift, o.h - .025, len + extension, .18, .37, .84, '#393737')
  if (len < 2.5) return
  if (i === 9) {
    for (const u of [2.88, len - 2.88]) box(u, 2.9, .105, 5.86, .058, .12, ink)
    for (const y of [1.94, 4.86]) {
      for (const dy of [-.56, .56]) box(len / 2, y + dy, len - 5.6, .067, .084, .12, ink)
      for (let j = 0; j < 4; j++) {
        const u = len / 2 + (j - 1.5) * 2.83
        sash(box, u, y, 2.56, .94, 3, '#dadbd2', 1)
        for (const side of [-1, 1]) box(u + side * .86, y, .84, .037, .15, .045, '#dadbd2')
        if (j % 2) {
          box(u, y - 1.1, .68, .46, .19, .39, '#dedcd5')
          box(u, y - 1.1, .58, .37, .394, .025, '#55565a')
          for (let k = -2; k <= 2; k++) box(u, y - 1.1 + k * .063, .56, .022, .414, .023, '#898c89')
        }
      }
    }
    return
  }
  const n = Math.max(1, Math.round(len / 3.7))
  for (let j = 0; j < n; j++) {
    const u = (j + .5) * len / n
    if (i === 6 && j === 0) {
      box(u, 1.2, 1.23, 2.53, .056, .13, ink)
      box(u, 1.16, 1.08, 2.4, .13, .04, '#6e5142')
    } else if (i === 6) {
      box(u, 4.02, 1.23, 2.41, .056, .13, ink)
      box(u, 4, 1.08, 2.28, .13, .04, '#6e5142')
    } else for (const y of [1.94, 4.86]) sash(box, u, y, 1.41, 1.03, 2, '#d9d7cd')
  }
  if (i === 6) {
    // External stair seen down the drive from the north side of 315.
    for (let j = 0; j < 15; j++) {
      box(.39 + j * .26, .1 + j * .19, .29, .19, .72, 1.4, stone)
      if (j % 2 === 0) box(.39 + j * .26, .68 + j * .19, .04, 1, 1.38, .04, ink)
    }
    box(4.45, 2.76, .94, .2, .72, 1.4, stone)
    b.box(-274.8, o.base + 2.5, -309.22, 4.86, .063, .064, ink, 0, .63)
    b.contacts.box(-274.8, -309.9, 4.1, 1.4, 0, o.base, o.base + 3.92)
  }
}

// Ridges run east–west. The porch gable sits south of the main ridge.
function gable(b, back, front, eave, z, half, rise, overhang) {
  const slope = Math.atan2(rise, half)
  const peak = eave + rise, run = half + overhang
  for (const x of [back, front]) {
    const tip = [x, peak, z]
    b.quad([x, eave, z - half], [x, eave, z + half], tip, tip, cedar, .76)
    for (let h = .14; h < rise; h += .19)
      b.box(x, eave + h, z, .042, .023, 2 * half * (1 - h / rise), '#544335')
  }
  for (const s of [-1, 1]) {
    const y = peak - run * Math.tan(slope) / 2
    const w = run / Math.cos(slope)
    b.box((back + front) / 2, y, z + s * run / 2, front - back + 1.12, .146, w,
      slate, 0, 0, s * slope)
    for (const x of [back - .56, front + .56])
      b.box(x, y - .036, z + s * run / 2, .136, .218, w + .06, sage, 0, 0, s * slope)
  }
}

function bungalow(b, o) {
  const y = o.base, x = -272.73, z = -293.25
  gable(b, -289.1, -275.24, y + o.h, -295.7, 5.02, 2.39, .68)
  gable(b, -277.6, x, y + 3.25, z, 2.55, 1.29, .68)
  // Small rear projection beyond the south eave.
  b.box(-284.8, y + 3.36, -290.87, 5.1, .16, 3.09, slate, 0, 0, .19)
  b.tread(-273.98, y + .06, z, 2.54, 1.08, 5.12, stone)
  flight(b, x, y, -293.92, 2.3, 4)
  b.box(x, y + 2.95, z, .25, .19, 5.73, sage)
  b.box(x, y + 3.25, z, .24, .116, 5.35, sage)
  b.contacts.box(-273.8, z, 3.24, 5.6, 0, y + 2.85, y + 4.62)
  for (const s of [-1, 1]) {
    const Z = z + s * 2.29
    b.box(x, y + 1.71, Z, .29, 2.36, .29, '#e8e5d9')
    for (const h of [.66, 2.79]) b.box(x, y + h, Z, .42, .147, .42, '#d8d7cc')
    b.box(x, y + 3.12, Z, .56, .21, .21, sage)
    b.contacts.box(x, Z, .38, .38, 0, y, y + 3)
    // Shallow scrolled timber braces above the porch beam.
    for (let j = 0; j < 8; j++) {
      const t = (j + .5) / 8
      b.box(x + .09, y + 3.115 + .14 * Math.cos(Math.PI * t), z + s * (.78 + t * 1.39),
        .134, .089, .2, sage, 0, 0, s * .31 * Math.sin(Math.PI * t))
    }
  }
}

function bungalowWall(b, o, i, len, box) {
  for (let v = .57; v < o.h; v += .19)
    box(len / 2, v, len, .026, .012, .038, '#554737')
  box(len / 2, .26, len, .54, .016, .08, '#685746')
  if (i === o.p.length - 1) {
    bungalow(b, o)
    // From the south corner toward the north, as seen from Wilson.
    sash(box, 1.49, 1.86, 2.1, 1.53, 3, sage)
    box(3.77, 1.74, 1.27, 2.35, .084, .19, sage)
    box(3.77, 1.71, 1.06, 2.22, .19, .053, '#b96136')
    box(3.77, 2.47, .74, .38, .23, .035, '#463931')
    box(3.45, 1.64, .061, .158, .271, .091, '#c49c65')
    sash(box, 7.47, 1.88, 2.33, 1.39, 3, sage)
    sash(box, 5.37, 4.58, 1.1, .82, 2, sage)
  } else if (len > 3.8) {
    const n = Math.round(len / 3.62)
    for (let j = 0; j < n; j++) sash(box, (j + .5) * len / n, 1.88, 1.76, 1.44, 3, sage)
    if (i === 1) sash(box, len / 2, 4.28, 1.19, .87, 2, sage)
  }
}

export function northWilsonWall(b, o, edge, length, box) {
  if (o.wilson === 'bungalow') bungalowWall(b, o, edge, length, box)
  if (o.wilson === 'court') courtWall(b, o, edge, length, box)
  if (o.wilson === 'apartments') apartmentWall(b, o, edge, length, box)
}

// The clipped hedge is taller under the south cottage. Leave clear gaps
// for both flights, the apartment drive and the bend in the bungalow path.
export function wilsonGarden(b, ground, sign) {
  const shrub = (x, z, h, width) => b.steps.shrubs.push([x, ground(x, z) - .06, z, h, width])
  for (let i = 0; i < 7; i++) {
    shrub(-264.4, -344.12 + i * .61, .56, .97)
    shrub(-264.49, -330.1 + i * .64, 1.19, 1.27)
    shrub(-266.4 - i * .78, -335.17, 1.25 + .2 * Math.sin(i), 1.56)
    shrub(-267.11, -285.35 + i * .85, 1.04, 1.44)
  }
  for (const z of [-321.05, -318.8, -310.9, -308.42]) shrub(-262.4, z, .89, 1.51)
  for (const z of [-291.38, -295.99, -297.32, -299.73]) shrub(-271.53, z, 1.1, 1.54)
  for (let i = 0; i < 8; i++) {
    shrub(-263 - i * 1.09, -301.31, .68, 1.04)
    for (let j = 0; j < 4; j++) {
      const phase = i * 2.4 + j * 4.1
      shrub(-261.7 - i * 1.22 + .42 * Math.cos(phase), -296.32 - j * 1.29 + .51 * Math.sin(phase),
        .39 + .15 * Math.cos(i + j), .64 + .24 * Math.sin(phase))
    }
    shrub(-261.4 - i * .7, -292.18 + .68 * Math.sin(i * 4.2), .32 + .17 * Math.sin(i), .78)
  }
  const x = -265.95, z = -295.31, y = ground(x, z)
  for (const s of [-1, 1]) b.box(x, y + .47, z + s * .61, .065, 1.08, .064, '#393637')
  b.contacts.box(x, z, .16, 1.31, 0, y, y + 1.04)
  for (const [j, text] of ['Caltech', 'Student-Faculty Programs', '315 S. Wilson Ave.     122'].entries())
    sign(x, z, .93 - j * .22, 1.29, text, Math.PI / 2, '#3c3434', '#fff8eb', .22)
}
