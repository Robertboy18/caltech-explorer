import { CanvasTexture, IcosahedronGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace }
  from 'three'
import { dimAtNight } from '../../engine/lighting'
import { hall, datedCorner, pierSpan, westPierSpan, facetDepth, rowPitch, firstRow, endBand, pierFoot,
  techDoor, techSouthPanes, northPane }
  from './hallPlan'

// Side elevations and terrace from Guignard (2019) and Antony-22 (2022).
// Widths and crown heights are the B23 measurements in hallPlan. The band,
// pane grid and lamps are estimated from a camera fit of the 2022 west
// photograph (1.6 px rms), +/- 0.3 m: the glass starts 5.4 m above the
// terrace in panes about 1.4 m wide and 1.1 m tall, four across each west
// wing and five across each east wing. Both ends follow the same pattern.
// Rooms light at night only in the two panes beside each pier, under 3 m,
// about the width that lit before the walls were widened. The whole 6 m
// wing would bury the Lloyd displays. The 2022 dusk view shows none lit.
const steel = '#24252a',
  white = '#eae8df',
  cast = '#e4e2da',
  pane = '#243440',
  // Dark grey solar glass with fine joints, and the polished wall below it.
  solar = '#494b4e',
  // Sky reflections lift the panes, so a darker joint reads as a black grid.
  joint = '#747983',
  granite = '#2c2d30',
  graniteJoint = '#4a4c50'
// Pale granite, close in value to the white frame in the walking-tour and
// 2022 photos.
const stone = ['#b7b3ab', '#bab6ae'],
  core = '#a6a29b',
  cap = '#a3a29e',
  fin = '#b9b5ad',
  seam = '#9b9791',
  grille = '#aba7a0'
const sides = [-1, 1]
const foliage = new IcosahedronGeometry(1, 1)
const glassFrom = 5.4

export function hallEnd(b, face, west, walk = face) {
  const span = west ? westPierSpan : pierSpan
  hallWings(b, face, span, west ? 4 : 5, walk)
  hallPier(b, face, span, west)
  pierScreens(b, face, span, west)
  if (west) {
    wallLamps(b, face)
    roofMasts(b, face)
  } else bracketLamps(b, face)
}

function hallWings(b, { box, pt }, span, columns, walk) {
  const half = hall.width / 2,
    edge = half - 0.65,
    top = hall.parapet - 0.4,
    width = edge - span / 2,
    depth = 11,
    rows = 34,
    row = (top - glassFrom) / rows
  for (const s of sides) {
    const middle = (s * (span / 2 + edge)) / 2
    const rooms = s * (span / 2 + (width * 2) / columns)
    // An undefined room light keeps the shared per-room night mask.
    for (const [from, to, room] of [[(s * span) / 2, rooms], [rooms, s * edge, 0]]) {
      const [left, right] = [from, to].sort((a, c) => a - c)
      b.quad(
        pt(left, glassFrom, depth + 0.026),
        pt(right, glassFrom, depth + 0.026),
        pt(right, top, depth + 0.026),
        pt(left, top, depth + 0.026),
        solar,
        1,
        room,
      )
    }
    for (let k = 1; k < columns; k++)
      box(s * (span / 2 + (width * k) / columns), (glassFrom + top) / 2,
        depth + 0.06, 0.034, top - glassFrom, 0.06, joint)
    for (let j = 1; j < rows; j++)
      box(middle, glassFrom + j * row, depth + 0.06, width, 0.034, 0.06, joint)
    // The white frame turns the corner and closes the top of each wing.
    box(s * (half - 0.325), (glassFrom + hall.parapet) / 2, depth + 0.18,
      0.65, hall.parapet - glassFrom, 0.62, white)
    box(middle, (top + hall.parapet) / 2, depth + 0.18, width, hall.parapet - top, 0.62, white)
    // Seen from above, the screen has a back where it rises past the deck.
    box(middle, (hall.roof + top) / 2, depth - 0.12, width, top - hall.roof, 0.1, '#b9b8b1')
    // A concrete band carries the glass. The dark wall below is recessed
    // behind the corner column.
    walk.box((s * (span / 2 + half)) / 2, endBand.v, endBand.r,
      half - span / 2, endBand.height, endBand.depth, cast)
    // Under the east wings the wall runs on to the mapped outline, past
    // which the walk under each long face opens (2010 view). It starts
    // behind the pier and reaches below the falling ground. The west face
    // stays open near its corners.
    const east = columns === 5,
      from = span / 2 - (east ? 0.5 : 0),
      to = east ? 7.45 : 6.75,
      foot = east ? -0.7 : -0.3
    box((s * (from + to)) / 2, (foot + 3) / 2, 10.06, to - from, 3 - foot, 0.12, granite)
    if (!east) continue
    // The polished panels show their joints in the 2010 view.
    for (const u of [4.9, 6.15]) box(s * u, 1.5, 10.125, 0.018, 3, 0.012, graniteJoint)
    box((s * (span / 2 + to)) / 2, 1.5, 10.125, to - span / 2, 0.018, 0.012, graniteJoint)
  }
}

// Joint heights above the terrace: panels about 1.45 m tall below the lamps
// and 1.1 m above, as in the 2022 west photograph.
const joints = [
  ...[1, 2, 3, 4].map((i) => 1.45 * i),
  ...Array.from({ length: 34 }, (_, i) => 5.8 + ((hall.peak - 5.8) * (i + 1)) / 35),
]

// Faceted sweep of the stone pier. The ends reach about 40 cm farther into
// the terrace than the centre.
function hallPier(b, { box, pt }, span, west) {
  const height = hall.peak,
    bottom = west ? pierFoot.west : pierFoot.east,
    v = (height + bottom) / 2
  box(0, v, 12.62, span, height - bottom, 3.96, core)
  const first = b.count
  for (let j = 0; j < 6; j++) {
    const u = span * (j / 6 - 0.5),
      t = u + span / 6
    const at = (x, y, d = 0) => pt(x, y, facetDepth(x, span) + d)
    // Additional vertices near the lights let the per-vertex wash fade
    // into the stone without a separate pass or real-time lights.
    const levels = west ? [bottom, 1, 2.7, 3.5, 4.45, 5.4, 7.5, 11, height] : [bottom, height]
    for (let i = 1; i < levels.length; i++) {
      const lo = levels[i - 1],
        hi = levels[i]
      b.quad(at(u, lo), at(t, lo), at(t, hi), at(u, hi), stone[j % 2])
    }
    b.quad(at(u, height), at(t, height), pt(t, height, 14.55), pt(u, height, 14.55), cap)
    if (j)
      b.quad(
        at(u - 0.009, bottom, 0.008),
        at(u + 0.009, bottom, 0.008),
        at(u + 0.009, height, 0.008),
        at(u - 0.009, height, 0.008),
        seam,
      )
    for (const h of joints)
      b.quad(at(u, h, 0.008), at(t, h, 0.008), at(t, h + 0.018, 0.008), at(u, h + 0.018, 0.008), seam)
  }
  for (const s of sides) box((s * span) / 2, v, 14.82, 0.1, height - bottom, 0.54, fin)
  if (!west) return
  const base = pt(0, 0, 0)[1],
    gap = 2.5
  b.uplight?.(first, (_x, y, z) => {
    const line = (z - 92) / gap
    const off = gap * (line - Math.round(line - 0.5) - 0.5)
    return 0.34 / (1 + 0.42 * (y - base - 4.15) ** 2 + 1.95 * off * off)
  })
}

const lamp = { radius: 0.175, sides: 8, low: 4.45, high: 5.43 }

// One brushed octagonal cylinder, closed at the top, centred at (u, r).
function lampBody(b, pt, u, r) {
  const { radius, sides, low, high } = lamp
  const at = (i, v) => {
    const a = (i * 2 * Math.PI) / sides
    return pt(u + radius * Math.cos(a), v, r + radius * Math.sin(a))
  }
  for (let i = 0; i < sides; i++) {
    b.quad(at(i, low), at(i + 1, low), at(i + 1, high), at(i, high), '#d5d6d8')
  }
  // Three quads close the top of each octagon.
  for (let i = 1; i < sides - 1; i += 2)
    b.quad(at(0, high), at(i, high), at(i + 1, high), at(i + 2, high), '#8f9296')
}

// Four brushed-metal cylinders throw their light down the stone.
function wallLamps(b, { pt, box }) {
  for (let k = 0; k < 4; k++) {
    const u = (k - 1.5) * 2.5,
      r = facetDepth(u, westPierSpan) + lamp.radius + 0.02
    lampBody(b, pt, u, r)
    // The lit mouth below is a box, the only shape that registers as a bulb
    // at night.
    box(u, lamp.low - 0.015, r, 0.25, 0.03, 0.25, '#ffedc3')
  }
}

// Two lamps on each side of the east pier, above the low link, held off the
// stone on thin arms. Each has a dark base around a small light. Positions
// and sizes are estimated from the tours and Guignard’s 2019 detail.
function bracketLamps(b, { pt, box }) {
  const { radius, low, high } = lamp,
    middle = (low + high) / 2,
    dark = '#333338',
    metal = '#8f9296'
  for (const s of sides)
    for (const out of [1.04, 2.93]) {
      const u = s * out,
        wall = facetDepth(u, pierSpan),
        r = wall + radius + 0.14
      lampBody(b, pt, u, r)
      box(u, middle, wall + 0.015, 0.14, 0.34, 0.06, metal)
      box(u, middle, (wall + r - radius) / 2, 0.045, 0.045, r - radius - wall + 0.04, metal)
      box(u, low - 0.035, r, 0.27, 0.07, 0.27, dark)
      box(u, low - 0.08, r, 0.12, 0.02, 0.12, '#ffedc3')
    }
}

// Two antennas lean out from the west corners, and short whips stand on the
// stone crest (2022 west photograph). Sizes are estimates.
function roofMasts(b, { pt }) {
  const rod = (u, v, U, V, r, width = 0.07) => {
    const w = width / 2
    b.quad(pt(u - w, v, r), pt(u + w, v, r), pt(U + w, V, r), pt(U - w, V, r), '#7d8286')
    b.quad(pt(u, v, r - w), pt(u, v, r + w), pt(U, V, r + w), pt(U, V, r - w), '#7d8286')
  }
  const foot = hall.parapet,
    r = 10.9
  for (const s of sides) {
    rod(s * 9.5, foot, s * 10.4, foot + 3.5, r)
    rod(s * 9.85, foot + 2.5, s * 10.5, foot + 2.3, r, 0.05)
  }
  for (const [u, length] of [[-1.3, 0.75], [0.2, 0.55], [3.1, 0.65]])
    rod(u, hall.peak, u, hall.peak + length, facetDepth(u, westPierSpan) - 0.2, 0.05)
}

// Perforation grids as [first, pitch, size, count]: columns across the return,
// rows up from the middle of the panel.
const westGrille = { columns: [12.65, 0.23, 0.11, 4], rows: [-0.7, 0.25, 0.14, 6] }
const eastGrille = { columns: [12.67, 0.3, 0.16, 3], rows: [-0.869, 0.266, 0.142, 7] }
// The east ground panel is taller and starts near the foot of the pier.
const eastGround = { ...eastGrille, rows: [-1.07, 0.25, 0.14, 9] }

// Both returns of each pier carry a perforated panel per floor. The pond
// panels sit lower, with the first upper grille just above the white band
// (Guignard, February 2019, and both tour approaches). Heights estimated.
function pierScreens(b, { pt }, span, west) {
  const upper = Array.from({ length: 9 }, (_, k) => ({
    v: (west ? firstRow + 1.05 : 6.6) + k * rowPitch,
    half: west ? 0.85 : 1.05,
    grid: west ? westGrille : eastGrille,
  }))
  const ground = west
    ? { v: 1.4, half: 0.85, grid: westGrille }
    : { v: 1.18, half: 1.22, grid: eastGround }
  for (const s of sides) {
    const flank = (out, r, R, v, V, color) => {
      const u = s * (span / 2 + out)
      const [near, far] = s > 0 ? [R, r] : [r, R]
      b.quad(pt(u, v, near), pt(u, v, far), pt(u, V, far), pt(u, V, near), color)
    }
    for (const { v, half, grid } of [ground, ...upper]) {
      flank(0.02, 12.5, 13.6, v - half, v + half, grille)
      const [left, across, width, columns] = grid.columns,
        [foot, up, height, rows] = grid.rows
      for (let i = 0; i < columns; i++)
        for (let j = 0; j < rows; j++) {
          const r = left + i * across,
            y = v + foot + j * up
          flank(0.04, r, r + width, y, y + height, '#3d3c3e')
        }
    }
  }
}

function northWindows(box, u) {
  box(0, 2.29, 6.68, 20.25, 4.66, 0.15, steel)
  for (let i = 0; i < 13; i++) {
    const column = (i - 6) * 1.55
    if (Math.abs(column - u) < 1.5) continue
    const [x, w] = northPane(-column)
    box(-x, 2.2, 6.79, w, 4.41, 0.08, pane)
    box(-x, 1.35, 6.84, w+.04, 0.045, 0.066, steel)
    if (i % 3 === 1) box(-x, 3.31, 6.842, w-.08, 1.92, 0.022, '#bab4a6')
  }
}

// Four small panels follow the terrain mesh at each door. Heights are
// samples relative to the west terrace, with 9 mm of clearance at each vertex.
function entryMat(b, pt, u, grade) {
  const at = (i, j) => pt(u + (i - 1) * 1.1, grade[j][i] + 0.009, 7.055 + j * 0.72)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++)
      b.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), '#34363b')
}

// South walk, 21:00–21:16. From the pond, a broad window precedes a
// second pair of doors. Two divided windows and polished stone separate
// these from the book return. Widths and offsets estimated from the walk.
function southWindows(b, { box, pt }, west) {
  const east = 4.65
  const { left, right, face } = datedCorner
  // Close the south wall against the exposed end of the east wing.
  const front = face - 92
  box((left + right) / 2 + 77.5, 1.825, (front + 6.68) / 2, right - left, 5.05, front - 6.68, granite)
  box(0, 1.8, 6.68, 20.25, 5.1, 0.15, granite)
  for (const y of [1.12, 2.47, 3.82]) box(0, y, 6.76, 20.2, 0.016, 0.012, '#47484a')
  for (const [x, width, sill, lower] of [
    ...techSouthPanes.map((span, i) => [...span, i ? '#829b92' : pane]),
    [7.55, 2.22, -0.26, pane],
  ]) {
    const bar = sill + 1.03
    box(x, sill + 1.33, 6.79, width + 0.16, 2.82, 0.1, steel)
    box(x, sill + 0.515, 6.85, width, 1.03, 0.04, lower)
    box(x, bar + 0.815, 6.85, width, 1.63, 0.04, pane)
    box(x, bar, 6.88, width + 0.08, 0.066, 0.04, steel)
  }
  // The pond-side threshold sits about 40 cm below the west terrace on
  // the existing terrain. This pair stays closed, with a loop on each leaf.
  box(east, 0.85, 6.83, 2.33, 2.84, 0.2, steel)
  for (const dir of sides) {
    const x = east + dir * 0.538
    box(x, 0.925, 6.946, 0.985, 2.35, 0.06, pane)
    box(x, -0.37, 6.95, 1.05, 0.24, 0.076, '#343337')
    box(east + dir * 0.18, 0.72, 7.08, 0.026, 0.314, 0.026, steel)
    for (const y of [0.55, 0.89]) {
      box(east + dir * 0.11, y, 7.08, 0.166, 0.026, 0.026, steel)
      box(east + dir * 0.04, y, 6.995, 0.026, 0.026, 0.144, steel)
    }
  }
  entryMat(b, pt, east, [
    [-0.335, -0.406, -0.433],
    [-0.393, -0.456, -0.468],
    [-0.45, -0.494, -0.495],
  ])
  entryMat(b, pt, west, [
    [0.038, 0.051, 0.066],
    [0.025, 0.037, 0.06],
    [0.016, 0.033, 0.053],
  ])
}

// The Library's TechHub perspective puts a pair of leaves at the west
// end of each glazed wall. The 2021 pumpkin-drop photograph shows dark
// hardware and a hooded orange box, likely the southwest book return.
export function techHub(b, face, south, walk = face) {
  const { box } = face,
    s = south ? 1 : -1,
    u = techDoor * s
  if (south) southWindows(b, face, u)
  else northWindows(box, u)
  box(u, 1.48, 6.87, 2.33, 3.04, 0.12, '#333338')
  box(u, 3.72, 6.89, 2.12, 1.37, 0.06, pane)
  for (const dir of sides) {
    const x = u + dir * 0.538
    box(x, 1.26, 6.946, 0.985, 2.35, 0.06, pane)
    box(x, 1.01, 7.017, 1.08, 0.074, 0.11, steel)
    box(x - dir * 0.41, 1.08, 7.079, 0.037, 0.46, 0.048, '#b3ac9e')
    box(x, 0.095, 7.01, 1.03, 0.14, 0.034, '#57585a')
  }
  box(u, 2.63, 6.975, 2.14, 0.24, 0.06, '#bbb8b0')
  box(u, 2.63, 7.016, 2.06, 0.17, 0.032, '#4c4b48')
  if (south) {
    const { box } = walk
    box(u + 1.92, 0.74, 7.32, 0.23, 1.48, 0.25, steel)
    box(u + 1.92, 1.21, 7.46, 0.135, 0.35, 0.03, '#bab4aa')
    box(u + 1.92, 1.3, 7.49, 0.09, 0.075, 0.02, '#433e39')
    const x = u + 2.81
    box(x, 0.52, 7.28, 0.82, 1.04, 0.75, '#d94b10')
    box(x, 1.19, 7.29, 0.854, 0.34, 0.79, '#e95814')
    box(x, 1.18, 7.698, 0.68, 0.15, 0.038, '#64311d')
    box(x, 1.338, 7.61, 0.873, 0.057, 0.35, '#f86c21')
  }
  // A square dark return between the door and the outside column.
  box(-s * 9.49, 2.2, 6.88, 1.09, 4.46, 0.28, '#353438')
}

// Bronze-gold letters about 30 cm tall with a shadow edge, spanning half of
// the 9.3 m pier between the two inner lamps (2022 west photograph). The
// strip follows the facets of the stone.
export function hallNameplate(scene, terrace) {
  const width = 5.8,
    height = 0.69,
    text = 'C A L T E C H    H A L L'
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = Math.round((1536 * height) / width)
  const ctx = canvas.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold ' + Math.round(0.61 * canvas.height) + 'px sans-serif'
  for (const [ink, x, y] of [['#271d12', 5, 7], ['#dcae6a', 0, 0]]) {
    ctx.fillStyle = ink
    ctx.fillText(text, 768 + x, canvas.height * 0.54 + y, 1440)
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const geometry = new PlaneGeometry(width, height, 48),
    at = geometry.attributes.position,
    middle = facetDepth(0, westPierSpan)
  for (let i = 0; i < at.count; i++) at.setZ(i, facetDepth(at.getX(i), westPierSpan) - middle)
  const mesh = new Mesh(geometry,
    dimAtNight(new MeshBasicMaterial({ map, transparent: true, alphaTest: 0.28 })))
  mesh.position.set(-77.5 - middle - 0.04, terrace + 3.33, 92)
  mesh.rotation.y = -Math.PI / 2
  mesh.userData.prepareShader = true
  scene.add(mesh)
  return mesh
}

export function hallPlanters(b, y) {
  const x = -95.4
  // Spacing estimated from the 2022 west photograph. The stair takes the
  // place of a fifth planter at the south end.
  for (const [j, z] of [82.6, 87.3, 92, 96.7].entries()) {
    b.cyl(x, y + 0.27, z, 0.56, 1.05, '#e4e3df')
    b.cyl(x, y + 0.8, z, 0.589, 0.083, '#faf8f1')
    b.cyl(x, y + 0.845, z, 0.516, 0.016, '#433533')
    b.shape(foliage, x, y + 1.21, z, 0.84, 0.61, 0.83, j % 2 ? '#3e562c' : '#354c2b', j)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + j
      b.shape(
        foliage,
        x + Math.sin(a) * 0.47,
        y + 1.12 + (i % 2) * 0.088,
        z + Math.cos(a) * 0.47,
        0.46,
        0.4,
        0.44,
        ['#465a2f', '#42562a', '#3b5127'][i % 3],
        a,
      )
    }
    b.contacts?.circle(x, z, 0.69, y - 0.48, y + 1.9)
  }
}
