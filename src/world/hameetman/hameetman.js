import { centerLids } from './hameetmanRoof'
import { westStair } from './hameetmanWest'
import { marketDoor, redSurround, doorFrame, patioGlass, patioRails, counterWindows } from './marketDoor'
import { facade } from '../kit/campus'
const snow = '#f8f7f2',
  graphite = '#363632',
  joint = '#dedbd2',
  glass = '#384a53'
const { PI } = Math
// Hameetman wraps the café terrace on its west and south sides. The upper
// floor carries over an open passage to the lawn along Olive Walk.
export function hameetman(b, o, clear, ground) {
  const y = o.base
  const box = (x, v, z, ...rest) => b.box(x, y + v, z, ...rest)
  const wall = (x, z, a, w) => {
    const f = facade(b, x, y, z, a)
    // Panel joints are filtered in the cladding shader.
    f.box(0, 4.04, 0, w, 0.105, 0.18, graphite)
    return { ...f, angle: a }
  }
  // The deeper black surrounds project from a common glazing plane.
  // On the south bay only the lower two lights share a mullion.
  function window({ box, pt, angle }, u, v, w, h, columns, depth = .34, fanlight = 0) {
    const bottom = v - h / 2 + .069, top = v + h / 2 - .069
    const inset = Math.min(.11, depth * .49)
    function frame(across, elevation, width, height, distance, reach = distance) {
      box(across, elevation, distance/2, width, height, distance, graphite)
      const [x, y, z] = pt(across, elevation, reach/2)
      b.contacts?.box(x,z,width,reach,angle,y-height/2,y+height/2)
    }
    if (depth > .15) frame(u, v, w - .096, h - .1, inset, inset + .013)
    else box(u, v, inset / 2, w, h, inset, graphite)
    // The tall stair slits have slim jambs. Full-size frame allowances
    // would leave less than half the opening glazed.
    function panes(count, low, high) {
      const pane = (w - .104) / count
      for (let i = 0; i < count; i++) {
        const slim = count === 1 && w < .3
        const l = u - w / 2 + (slim ? .036 : .075) + pane * i
        const r = slim ? u + w / 2 - .036 : l + pane - .046
        b.quad(
          pt(l, low, inset + .013), pt(r, low, inset + .013),
          pt(r, high, inset + .013), pt(l, high, inset + .013),
          ['#466875', '#4e7783', glass, '#28424b'][(i + columns) % 4],
          .6,
        )
      }
    }
    panes(columns, bottom, top - fanlight)
    if (fanlight) panes(1, top - fanlight + .055, top)
    // Plain slots have a narrow reveal. Boxed shades have solid jambs.
    if (depth <= .15) return
    for (const side of [-1, 1]) {
      frame(u + side * (w / 2 - .024), v, .048, h, depth)
      frame(u, v + side * (h / 2 - .025), w - .096, .05, depth)
    }
  }
  centerLids(box,snow)
  // Retain the opaque west spine and the shop stockroom. The public café
  // and lobby use the same geometry through the glass as they do indoors.
  box(117, 1.55, 46.71, 2.62, 5, 42.28, snow)
  box(124.59, -0.451, 46.71, 17.78, 0.96, 42.28, '#7d7166')
  box(121.12, 1.55, 39.3, 5.7, 5, 10.9, '#4c4943')
  // The filmed west approach looks under the projecting stair enclosure.
  // The pale screen closes the bottom. The gap is a sight line only.
  box(117.81, 6.18, 27.13, 8.25, 5.64, 3.16, snow)
  box(118.81, 1.18, 27.13, 6.25, 4.36, 3.16, snow)
  box(114.685, 0.505, 27.13, 2, 3.01, 3.16, snow)
  box(114.685, 2.035, 27.13, 2, 0.05, 3.16, joint)
  box(114.685, 3.32, 27.13, 2, 0.08, 3.16, '#8a8881')
  box(115.661, 2.67, 27.13, 0.05, 1.22, 3.13, '#c7bfb0')
  // A shaded return is visible against the slot on the approach.
  box(115.51, 3.147, 27.12, 0.28, 0.35, 2.86, '#8d887d')
  box(115.145, 3.098, 27.12, 1.075, 0.075, 2.86, '#767063', 0, -0.325)
  box(117.81, 9, 27.13, 8.33, .12, 3.25, '#bcb9ae')
  westStair(b, y, clear, ground)
  const east = wall(133.57, 39.275, PI / 2, 27.45)
  const eastBars = Array.from({ length: 18 }, (_, i) => 13.725 - 1.437 * i)
  storefront(clear, east, -11.037, 13.725, eastBars)
  storefront(clear, east, -13.725, -13.093, [-13.725])
  // Brushed double doors at the bookstore end, separate from the red portal.
  patioEntry(b, y, clear)
  // Courtyard, from the red portal south to the bookstore.
  for (const u of [9, 0]) window(east, u, 6.48, 4.42, 2.68, 4, .52)
  window(east, -9, 6.48, 2.08, 2.68, 2, .52)
  const north = wall(127.77, 25.55, PI, 11.63)
  storefront(clear, north, -5.815, -3.98, [-5.785, -3.98])
  storefront(clear, north, -0.88, 5.815, [-0.88, 0.63, 2.18, 3.73, 5.28])
  pane(clear, north, -3.98, -0.88, marketDoor.top + marketDoor.rise)
  north.box(-2.43, 3.221, 0.021, 3.11, 0.06, 0.123, graphite)
  window(north, -1.65, 6.48, 4.84, 2.68, 5)
  // Lower glass by the counter is screened. Keep the band segmented so
  // the narrow vertical members stay continuous down to the sill.
  for (let j = 1; j < counterWindows.length; j++) {
    const left = counterWindows[j - 1] - 2.43
    const right = counterWindows[j] - 2.43
    north.box((left + right) / 2, .647, -.024, right - left - .052, .847, .018, '#93b2a3')
  }
  rdMark(b, north, -.125, .64, .82, .44, '#a3292e')
  redSurround(box)
  const { x, z, rise, top, head, wall: rear, depth, half, reveal, bar } = marketDoor
  const doors = facade(b, x, y, z, PI)
  for (const s of [-1, 1]) box(x + s * marketDoor.leaf, 3.04, rear, 0.052, 0.36, 0.11, graphite)
  doorFrame(
    (u, v, w, h) => box(x + u, v + rise, z - 0.027, w, h, 0.054, '#323133'),
    (u, v, w, h) => pane(clear, doors, u - w / 2, u + w / 2, v + rise - h / 2, v + rise + h / 2, 0.025),
  )
  b.contacts?.box(x, z, 2 * reveal, 0.14, 0, y - 0.2, y + head + rise)
  b.contacts?.box(x, rear - depth / 2, 2 * reveal, depth, 0, y + head + rise, y + top + rise)
  for (const s of [-1, 1]) {
    const jamb = x + s * (half + reveal) * 0.5
    b.contacts?.box(jamb, rear - depth / 2, half - reveal, depth, 0, y - 0.2, y + top + rise)
    box(jamb, 1.61, rear - depth - 0.004, half - reveal, 0.012, 0.009, '#991922')
    box(x + s * 0.095, bar + 0.123, z - 0.143, 0.039, 0.395, 0.039, '#d1d0ca')
    for (const v of [bar + 0.006, bar + 0.286])
      box(x + s * 0.095, v, z - 0.084, 0.042, 0.045, 0.116, '#a6a6a5')
  }
  // White split R/D emblem on the east jamb, visible along the courtyard.
  const rd = facade(b, x + half, y, rear - depth / 2, PI / 2)
  rd.box(0, 1.492, 0.005, depth, 0.014, 0.012, '#8a111c')
  rd.box(-0.157, 0.431, 0.009, 0.136, 0.153, 0.034, '#63202c')
  rd.box(-0.157, 0.431, 0.038, 0.08, 0.094, 0.055, '#777675')
  rdMark(b, rd, 0, 2.12, .71, .56, '#fffef7')
  // Stair to the upper terrace and railing.
  for (let i = 0; i < 22; i++) {
    const h = (i + 1) * 0.192
    b.tread(126.37 - i * 0.254, y + h * 0.5 - 0.19, 24.51, 0.258, h + 0.38, 2.06, '#c9c5b8')
    // Follow each tread so the short end of the rail has open air above it.
    const x = 126.37 - i * .254
    b.steps?.solids?.box(x,23.445,.256,.111,0,y-.36,y+h+1.055)
    b.steps?.solids?.box(x,25.42,.256,.08,0,y+h+.75,y+h+1.055)
    // Seat the posts in the cheek, clear of its outer face.
    if (!(i % 3)) box(126.37 - i * 0.254, h + 0.5375, 23.43, 0.043, 0.835, 0.04, graphite)
  }
  stairCheek(b, y)
  box(123.68, 3.13, 23.43, 6.92, 0.065, 0.061, graphite, 0, -0.647)
  // Slim rail on the inner wall, bracketed to the storefront mullions.
  box(123.68, 3.13, 25.4, 6.92, 0.038, 0.038, graphite, 0, -0.647)
  for (const x of [125.59, 124.04, 122.49])
    box(x, 3.13 + ((123.68 - x) * 0.192) / 0.254, 25.435, 0.024, 0.024, 0.09, graphite)
  // Level return to the north-facing upper door.
  b.tread(119.4, y + 4.124, 23.78, 3.02, 0.2, 3.55, '#d6d1c6')
  landingCanopy(b, y)
  box(117.97, 6.22, 22.32, 0.18, 4.1, 0.18, graphite)
  box(119.4, 5.56, 25.47, 1.72, 2.68, 0.16, graphite)
  // Set the leaf slightly inward toward the south.
  const door = facade(b, 119.4, y, 25.22, PI + 0.21)
  door.box(0, 5.49, 0, 1.5, 2.53, 0.09, '#665548')
  door.box(0, 5.95, 0.06, 1.18, 1.13, 0.045, glass)
  door.box(0.58, 5.28, 0.1, 0.055, 0.42, 0.09, '#d7d2bd')
  for (const s of [-1, 1]) box(119.4 + s * 0.83, 5.56, 25.22, 0.16, 2.68, 0.58, graphite)
  box(119.4, 6.9, 25.22, 1.82, 0.16, 0.58, graphite)
  box(117.96, 4.78, 23.78, 0.14, 1.14, 3.52, snow)
  box(119.55, 4.79, 22.08, 3.34, 1.16, 0.13, snow)
  box(121.15, 4.79, 22.73, 0.12, 1.16, 1.42, snow)
  b.steps?.solids?.box(117.96, 23.78, 0.14, 3.52, 0, y + 4, y + 5.36)
  b.steps?.solids?.box(119.55, 22.08, 3.34, 0.13, 0, y + 4, y + 5.36)
  b.steps?.solids?.box(121.15, 22.73, 0.12, 1.42, 0, y + 4, y + 5.36)
  box(116.19, 4.11, 23.72, 3.89, 0.14, 0.35, '#ccc7b9')
  const south = wall(132.4, 67.88, 0, 33.4)
  // Centers estimated from the south elevation over the surveyed 33.4 m
  // frontage. The small windows skip the western half of the stockroom.
  for (const x of [120.91, 130.98, 136.14, 142.30])
    window(south, x - 132.4, 7.36, .52, 1.37, 1, .12)
  for (const x of [128.41, 133.56, 144.74])
    window(south, x - 132.4, 8.68, .52, 1.37, 1, .12)
  window(south, 139.26 - 132.4, 7.36, 1.81, 4.12, 2, .63, 1.32)
  hameetmanShop(b, y, clear)
  const patio = wall(141.34, 53, PI, 15.5)
  window(patio, -3.26, 7.23, 1.81, 3.93, 2)
  const end = wall(149.1, 60.45, PI / 2, 14.91)
  window(end, 60.45 - 63.8, 7.26, 3.2, 2.47, 3, .48)
  const back = facade(b, 115.69, y, 46.72, -PI / 2)
  // Goodale west elevation, with slots rather than grouped ribbon windows.
  const northwest = facade(b, 113.685, y, 27.13, -PI / 2)
  // Three west slits, two on the short return and one over the well
  // farther south. The counts follow the walk, heights are estimates.
  for (const u of [.13, .51, .89]) window(northwest, u, 6.82, .267, 2.02, 1, .042)
  const corner = facade(b, 114.78, y, 28.71, 0)
  for (const u of [-.25, .25]) window(corner, u, 6.82, .267, 2.02, 1, .042)
  window(facade(b, 114.8, y, 53.79, 0), 0, 6.82, .267, 2.02, 1, .042)
  for (const z of [38.95, 39.34, 43.69, 44.08])
    for (const h of [1.76, 5.37]) window(back, z - 46.72, h, .28, 1.36, 1, .12)
  for (const z of [56.95, 59, 61.08]) window(back, z - 46.72, 8.68, .52, 1.37, 1, .12)
  window(back, 56.95 - 46.72, 1.64, .52, 1.37, 1, .12)
  hameetmanPassage(b, y)
}

// Solid pale side of the north stair, from a low squared toe to the landing.
// It laps 2 cm over the tread ends and stays behind the rail's outer face.
function stairCheek(b, y) {
  const toe = 126.49, crest = 120.93, outer = 23.402, inner = 23.5
  const foot = y - 0.36
  // Six centimetres above the line through the tread nosings.
  const lip = (x) => y + 0.252 + ((126.499 - x) * 0.192) / 0.254
  const side = (z, a, c) => b.quad([a, foot, z], [c, foot, z], [c, lip(c), z], [a, lip(a), z], snow)
  const end = (x, a, c) => b.quad([x, foot, a], [x, foot, c], [x, lip(x), c], [x, lip(x), a], snow)
  side(outer, toe, crest)
  side(inner, crest, toe)
  end(toe, inner, outer)
  end(crest, outer, inner)
  b.quad(
    [toe, lip(toe), outer],
    [crest, lip(crest), outer],
    [crest, lip(crest), inner],
    [toe, lip(toe), inner],
    snow,
  )
}

// White boxed canopy over the high landing, with timber set up inside the
// fascia and three flush downlights.
function landingCanopy(b, y) {
  const x = 119.62, z = 23.3
  const box = (u, v, r, ...rest) => b.box(x + u, y + v, z + r, ...rest)
  b.contacts?.box(x,z,4.94,3.54,0,y+8.185,y+8.515)
  b.contacts?.box(117.97,22.32,.18,.18,0,y+4.17,y+8.27)
  box(0, 8.385, 0, 4.76, 0.22, 3.36, snow)
  for (const s of [-1, 1]) {
    box(0, 8.35, s * 1.71, 4.94, 0.33, 0.12, snow)
    box(s * 2.41, 8.35, 0, 0.12, 0.33, 3.3, snow)
  }
  // Only the underside shows. Tuck the board ends into the fascia.
  const timber = ['#966044', '#a56e4c', '#9b6546', '#aa7249']
  const count = 20, width = 3.32 / count, level = y + 8.25
  for (let i = 0; i < count; i++) {
    const near = z - 1.66 + i * width, far = near + width
    b.quad(
      [x - 2.36, level, near],
      [x + 2.36, level, near],
      [x + 2.36, level, far],
      [x - 2.36, level, far],
      timber[(i * 5 + (i >> 2)) % 4],
    )
  }
  for (const u of [-1.5, 0, 1.5]) {
    b.fixtures?.push([x + u, level - .012, z])
    const rim = (i) =>
      [x + u + 0.08 * Math.cos((i * PI) / 4), level - 0.012, z + 0.08 * Math.sin((i * PI) / 4)]
    for (const corners of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]])
      b.quad(...corners.map(rim), '#f9f3da')
  }
}

function pane(clear, { pt }, left, right, bottom = 0.13, top = 4.04, r = 0.014) {
  clear?.quad(
    pt(left, bottom, r),
    pt(right, bottom, r),
    pt(right, top, r),
    pt(left, top, r),
    '#92babc',
  )
}
function storefront(clear, f, left, right, mullions) {
  pane(clear, f, left, right)
  for (const x of mullions) f.box(x, 2.03, 0.021, 0.048, 4.02, 0.119, graphite)
  f.box((left + right) / 2, 3.221, 0.023, right - left, 0.06, 0.123, graphite)
  f.box((left + right) / 2, 0.113, 0.012, right - left, 0.224, 0.111, '#777670')
}

// Shared between the campus view and the lightweight view from the café.
export function hameetmanShop(b, y, clear) {
  // The south display returns behind the white end wall. Stop the stockroom
  // well short of the glass so the display is visible from Olive Walk.
  b.box(123.26, y + 1.55, 60.29, 9.95, 5, 10.25, '#484442')
  b.box(119.65, y + 1.55, 66.62, 7.9, 5, 2.52, snow)
  // Eight narrow bays, with the break near x=123.6 estimated from the
  // walking view. The stockroom to the west has a solid exterior.
  const display = facade(b, 123.6, y, 67.88, 0)
  storefront(clear, display, 0, 9.97, Array.from({ length: 9 }, (_,i) => i * 9.97 / 8))
  display.box(-4.15, .123, .006, 7.26, .24, .055, '#b2afa7')
  // Two different diameters on the south wall, just above the base.
  for (const [x,r] of [[116.34,.053],[116.79,.083]]) {
    if (b.rail) b.rail(x, y+.48, 67.925, r, .112, graphite, PI/2, PI/2)
    else display.box(x-123.6, .48, .045, 2*r, 2*r, .112, graphite)
  }
  display.box(-7.14, 5.39, .096, .126, .09, .208, graphite)
  display.box(-7.14, 5.42, .183, .189, .065, .123, '#555555')
  storefront(
    clear,
    facade(b, 133.57, y, 60.44, PI / 2),
    -7.44,
    7.44,
    Array.from({ length: 11 }, (_, i) => 7.44 - 1.488 * i),
  )
}

// The 2024 tour and walk from Olive Walk show a continuous timber soffit,
// a recessed return stair to the right and shop windows to the left.
export function hameetmanPassage(b, y) {
  const box = (x, v, z, ...rest) => b.box(x, y + v, z, ...rest)
  box(146.91, 1.55, 54.98, 4.38, 5, 3.96, '#dbd6cd')
  box(146.91, 1.55, 66.74, 4.38, 5, 2.28, '#dbd6cd')
  box(148.694, 1.55, 59.49, 0.806, 5, 5.1, '#bcb2a6')
  box(144.957, 1.55, 59.49, 0.474, 5, 5.1, '#dfd9ce')
  for (const v of [0.13, 1.301, 2.476, 3.656]) box(144.716, v, 57.52, 0.017, 0.012, 9.04, joint)
  for (let j = 0; j < 18; j++) {
    const h = 0.175 * (j + 1),
      z = 61.911 - j * 0.267
    box(146.74, h / 2, z, 3.12, h, 0.268, '#aba195')
    box(146.74, h, z + 0.101, 3.12, 0.024, 0.058, '#625c55')
    if (j % 3 === 0) box(146.767, h + 0.51, z, 0.042, 1.02, 0.047, graphite)
  }
  for (const x of [145.25, 146.767, 148.23]) {
    for (const h of [0.54, 0.999])
      box(x, 1.663 + h, 59.641, 0.044, 0.047, 5.61, graphite, 0, 0, 0.58)
    box(x, 1.164, 61.99, 0.043, 0.058, 0.264, graphite)
  }
  // Bronze dedication plaque on the passage wall and bin outside the stair.
  box(144.69, 1.658, 66.77, 0.069, 0.926, 1.56, '#c4ab86')
  box(144.652, 1.658, 66.77, 0.024, 0.865, 1.486, '#655344')
  // Only the west face of each engraved line can be seen. Keep them
  // coplanar with one another and slightly proud of the bronze backing.
  for (let i = 0; i < 17; i++) {
    const h = y + 1.97 - i * 0.04
    const l = 66.11, r = l + (i % 4 ? 1.33 : 1.09)
    b.quad([144.636,h,l], [144.636,h,r], [144.636,h+.011,r], [144.636,h+.011,l], '#bca982')
  }
  // Walking Through Caltech, 20:44. A pale hollow block beside the bin.
  // Keep the opening facing the passage and the central stair approach free.
  const x = 147.93, z = 62.65
  for (const sign of [-1, 1]) {
    box(x, 0.395 + sign * 0.326, z, 0.87, 0.105, 0.65, '#d4c4a7')
    box(x + sign * 0.38, 0.395, z, 0.11, 0.55, 0.65, '#cfc0a4')
  }
  b.contacts?.box(x, z, 0.87, 0.65, 0, y - 0.2, y + 0.78)
  box(149.009, 0.46, 62.611, 0.612, 0.92, 0.573, '#464039')
  box(149.009, 0.944, 62.611, 0.662, 0.114, 0.623, '#312e29')
  box(148.688, 0.815, 62.611, 0.032, 0.154, 0.398, '#1d1b1a')
  b.contacts?.box(149.009, 62.611, 0.67, 0.625, 0, y - 0.19, y + 1.04)
  // Low foliage in the narrow bed along the eastern wall.
  box(144.404, 0.032, 57.47, 0.574, 0.101, 8.905, '#7f6e58')
  b.contacts?.box(144.44, 57.47, 0.531, 8.9, 0, y - 0.15, y + 0.56)
  for (let i = 0; i < 31; i++) {
    const x = 144.373 + 0.094 * Math.sin(i * 7),
      z = 53.14 + i * 0.286
    for (let j = 0; j < 7; j++) {
      const a = i + j * 0.897,
        h = 0.39 + 0.13 * Math.sin(i * 3 + j * 0.82)
      b.quad(
        [x, y + 0.06, z],
        [x + 0.256 * Math.sin(a), y + h, z + 0.283 * Math.cos(a)],
        [x + 0.107 * Math.sin(a + 0.51), y + h * 0.71, z + 0.137 * Math.cos(a + 0.51)],
        [x + 0.048 * Math.sin(a + 1), y + 0.087, z + 0.061 * Math.cos(a + 1)],
        ['#446238', '#4d763b', '#667f45', '#819454'][(i + j) % 4],
      )
    }
  }
  // Shallow shop display along the passage. Keep the through-view into
  // the patio clear from the north lobby instead of blocking the corner.
  box(130.893, 3.958, 60.479, 5.357, 0.112, 14.828, '#3d3633')
  box(128.271, 1.967, 60.212, .101, 4.038, 10.304, '#8e877e')
  // Four shelf runs share an opaque backing. Spines are flat front faces
  // inside the display, with real ledges casting the horizontal shadows.
  box(125.91, 3.957, 66.64, 4.62, .114, 2.47, '#393632')
  box(125.96, 1.27, 66.31, 4.59, 2.54, .12, '#393b36')
  const rack = facade(b, 125.96, y, 66.55, 0)
  const spines = ['#c7c6ad','#324348','#94684f','#e2dac6','#794b33','#b0b09f','#363c3e']
  for (let i = 0; i <= 4; i++) {
    rack.box((i - 2) * 1.135, 1.29, 0, .06, 2.58, .47, '#413b32')
    const v = .32 + i * .455
    rack.box(0, v, 0, 4.58, .06, .5, '#756853')
    for (let j = 0; j < 20; j++) {
      const u = -2.22 + .227 * j, top = v + .305 + (j * 5 + i * 3) % 7 * .018
      b.quad(rack.pt(u,v+.03,.18),rack.pt(u+.193,v+.03,.18),
        rack.pt(u+.193,top,.18),rack.pt(u,top,.18),spines[(j*3+i)%spines.length])
    }
  }
  for (let j = 0; j < 5; j++) {
    const z = 56.21 + 2.303 * j
    box(129.323, 3.568, z, 1.14, 0.051, 0.111, '#fff8cf')
    box(131.684, 3.568, z, 1.14, 0.051, 0.111, '#fff8cf')
    for (const x of [128.837, 131.43]) {
      const rows = x < 129 ? 4 : 2
      box(x, 0.171, z, 0.826, 0.326, 1.755, '#5d5146')
      for (let k = 0; k < rows; k++) {
        const v = 0.367 + k * 0.46
        box(x, v, z, 0.836, 0.078, 1.769, '#b48f69')
        for (let i = 0; i < 6; i++)
          box(
            x + 0.084,
            v + 0.18,
            z - 0.711 + i * 0.284,
            0.41,
            0.304,
            0.253,
            ['#bda58d', '#364451', '#c07035', '#514845', '#e1d6c2'][(i + j + 2 * k) % 5],
          )
      }
    }
  }
  box(139.127, 4.002, 60.44, 11.289, 0.103, 14.88, '#593e32')
  box(146.916, 3.971, 63.82, 4.469, 0.13, 3.57, '#e1ddd1')
  // More sky reaches the open ends than the middle of the passage.
  // Bake that falloff into the timber instead of adding another light.
  const boards = ['#bd8156', '#bf8559', '#cb8b5d', '#bb8058', '#c8895e', '#c47f50', '#c18a60']
  const shade = ['#966044', '#9e6849', '#a56e4c', '#a16a4c', '#ac7754', '#9b6546', '#aa7249']
  for (let i = 0; i < 104; i++) {
    const x = 133.57 + (i + 0.5) * 0.1073
    const split = 57.19 + ((i * 91) % 67) * 0.091
    const start = 54.28 + (split - 57.19) * 0.324
    const end = 66.65 - ((i * 23) % 11) * 0.17
    // Only the underside is visible. The backing closes the narrow joints.
    const plank = (a, c, tint) => b.quad(
      [x - 0.052, y + 3.9325, a],
      [x + 0.052, y + 3.9325, a],
      [x + 0.052, y + 3.9325, c],
      [x - 0.052, y + 3.9325, c],
      tint,
    )
    plank(53, start, boards[i % 7])
    plank(start, end, shade[(i + 3) % 7])
    plank(end, 67.88, boards[(i + 5) % 7])
  }
  eastOpening(b, y, shade)
  for (const [i, x] of [135.33, 138.45, 141.55, 143.44].entries()) {
    for (let j = 0; j < 4; j++) {
      const z = 54.29 + 3.535 * j + (i % 2) * 1.42
      box(x, 3.915, z, 1.172, 0.043, 0.25, '#9d8066')
      box(x, 3.893, z, 1.115, 0.023, 0.197, '#f9f3da')
    }
  }
  for (const x of [134.08, 143.94]) {
    box(x, 4.747, 67.974, 0.295, 0.108, 0.233, '#4e4d48')
    box(x, 4.676, 68.035, 0.285, 0.045, 0.153, '#fff3d4')
  }
  box(146.14, 1.72, 67.917, 0.729, 1.009, 0.078, '#c4b79c')
  box(146.14, 1.72, 67.961, 0.611, 0.872, 0.018, '#84654d')
  for (let i = 0; i < 14; i++)
    box(146.14, 2.032 - i * 0.051, 67.974, i % 4 ? 0.423 : 0.292, 0.012, 0.008, '#d6bf98')
}

// Brick return and timber soffit seen through the east opening from the
// public walk. Course size and tones are estimates.
function eastOpening(b, y, timber) {
  const left = 145.4, right = 148.3, foot = 0.68, head = 3.88
  const ash = '#b3b1aa', mortar = '#a48a7c'
  const tones = ['#945a49', '#7f4739', '#9a604c', '#85493a']
  // North faces, wound from east to west.
  const face = (a, c, low, high, z, tint) =>
    b.quad([c, y + low, z], [a, y + low, z], [a, y + high, z], [c, y + high, z], tint)
  face(left, right, foot, head, 65.59, '#8a5041')
  // The trim starts inside the pier and covers the edges of the brick sheet.
  b.box((left + right) / 2, y + foot - 0.02, 65.583, 3, 0.04, 0.054, ash)
  for (const x of [left - 0.02, right + 0.02])
    b.box(x, y + 2.279, 65.587, 0.04, 3.218, 0.044, ash)
  // Bed joints and a few bricks per course share one plane without overlap.
  const courses = () => {
    for (let i = 0; i < 40; i++) {
      const v = foot + i * 0.08
      if (i) face(left, right, v - 0.005, v + 0.005, 65.582, mortar)
      for (const [n, k] of [i * 5, i * 5 + 4 + (i % 3)].entries()) {
        const x = left + (k % 11) * 0.24 + (i % 2) * 0.12
        face(x, x + 0.23, v + 0.007, v + 0.073, 65.582, tones[(i * 3 + (i >> 2) + n) % 4])
      }
    }
  }
  if (b.fine) b.fine(courses)
  else courses()
  // Continue the passage boards just below the pale soffit.
  const west = 144.75, east = 149.1, north = 62.045, south = 65.6
  const level = y + 3.894, top = y + 3.908, width = (east - west) / 40
  for (let i = 0; i < 40; i++) {
    const x = west + i * width
    b.quad([x, level, north], [x + width, level, north],
      [x + width, level, south], [x, level, south], timber[(i * 5 + (i >> 2)) % 7])
  }
  // Close the three open edges up to the soffit.
  const lip = ([x, z], [u, w]) =>
    b.quad([x, level, z], [u, level, w], [u, top, w], [x, top, z], timber[0])
  lip([west, north], [west, south])
  lip([east, south], [east, north])
  lip([east, north], [west, north])
  b.box((west + east) / 2, y + 3.885, 63.82, 3.95, 0.022, 0.05, '#f9f3da')
}

// The same split mark appears in white on the courtyard jamb and in red
// on the privacy film. Only paint its front, slightly clear of the surface.
function rdMark(b, { pt }, x, y, w, h, tint) {
  const point = (u,v) => pt(x + (u / 100 - .5) * w, y + (.5 - v / 100) * h, .009)
  for (const [u,v,a,d] of [
    [0,30,40,9], [0,39,8,32], [33,39,7,7], [8,46,32,8],
    [49,0,2,100], [59,30,38,9], [92,39,8,23], [59,62,38,9], [59,39,7,23],
  ]) {
    b.quad(point(u,v+d),point(u+a,v+d),point(u+a,v),point(u,v),tint)
  }
  b.quad(point(12,54),point(34,71),point(42,71),point(23,54),tint)
}

// East entrance, Walking Through Caltech 20:54. The square U pulls are
// fastened through the glass. The independent opener is on the north side.
export function patioEntry(b, y, clear) {
  const f = facade(b, patioGlass.x, y, patioGlass.z, PI / 2)
  const edge = 2 * patioGlass.halfLeaf
  if (clear) pane(clear, f, -edge, edge, 0.09, 4.04, patioGlass.pane)
  const { box, pt } = f
  const alloy = '#c6c8c4'
  patioRails((u, v, w, h) => box(u, v, .039, w, h, .123, alloy))
  for (const s of [-1, 1]) {
    const u = s * patioGlass.halfLeaf
    for (const v of [.958,1.356]) box(s * patioGlass.pull, v, .104, .035, .035, .206, '#b9bdbb')
    box(s * patioGlass.pull, 1.157, .201, .035, .433, .034, '#e2e3de')
    box(s * 1.04, 1.32, .04, .067, 2.64, .146, alloy)
    box(s * 1.04, 3.34, .024, .059, 1.4, .12, graphite)
    // Two-colour round safety labels and a narrow line of white vinyl.
    const disc = (a) => pt(u + Math.cos(a) * .112, 1.46 + Math.sin(a) * .112, .024)
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3
      b.quad(pt(u,1.46,.024),disc(a),disc(a+PI/6),disc(a+PI/3),i<3?'#d8dfac':'#378597')
    }
    box(u, 1.266, .022, .447, .024, .009, '#f3f1df')
  }
  box(0, 3.221, .021, 2.06, .06, .123, graphite)
  box(1.405, .594, .317, .172, 1.188, .192, '#a4a6a4')
  box(1.405, 1.194, .317, .181, .037, .199, graphite)
  box(1.405, 1.054, .419, .128, .16, .022, '#353941')
  box(1.405, 1.055, .434, .062, .068, .012, '#dbddda')
  b.contacts?.box(patioGlass.x + .317, patioGlass.z - 1.405, .192, .172, 0, y - .03, y + 1.22)
}
