import { ExtrudeGeometry, MeshBasicMaterial, Path, Shape } from 'three'
import { painted } from '../../interiors/roomKit'
import { balloonFinishes } from './galcitBalloon'

// The JFAK photographs distinguish the pale lobby lantern from the
// green, double-height test bay. Fit the views to the existing gallery
// bounds and walkable aisle. These are not plans of the adjoining labs.
const sides = [-1, 1]
const trim = '#a5a59c'
const lime = '#c1c679'
const black = '#262628'
const lip = 3.72, lobby = 1.88, edge = 4.04, back = -5.74

export const galleryFinishes = {
  ...balloonFinishes,
  diffuser: map => new MeshBasicMaterial({ map }),
}

function lantern() {
  const sheet = new Shape()
  sheet.moveTo(-5.03, -.63)
  sheet.bezierCurveTo(-4.72, -2.88, -.94, -1.78, 1.49, -2.23)
  sheet.bezierCurveTo(4.3, -2.78, 5.68, -.69, 4.88, 1.18)
  sheet.bezierCurveTo(4.01, 3.22, .86, 1.41, -1.67, 2.04)
  sheet.bezierCurveTo(-4.56, 2.76, -5.48, 1.18, -5.03, -.63)
  const hole = new Path()
  hole.moveTo(-2.87, .29)
  hole.bezierCurveTo(-2.25, 1.94, .19, .76, 1.65, .86)
  hole.bezierCurveTo(3.89, .99, 2.86, -1.65, 1.07, -1.24)
  hole.bezierCurveTo(-.86, -.78, -3.34, -.98, -2.87, .29)
  sheet.holes.push(hole)
  for (const side of sides) {
    const slot = new Path(), x = side * 4.28
    slot.moveTo(x - .298, .602)
    slot.lineTo(x - .298, 1.198)
    slot.lineTo(x + .298, 1.198)
    slot.lineTo(x + .298, .602)
    slot.closePath()
    sheet.holes.push(slot)
  }
  const geom = new ExtrudeGeometry(sheet, { depth: .178, curveSegments: 10, bevelEnabled: false })
  const { uv, position } = geom.attributes
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, .5 + position.getX(i) / 11, .5 - position.getY(i) / 5.2)
  }
  return geom.rotateX(Math.PI / 2)
}

function lightSheet() {
  return painted(1024, 512, (c, w, h) => {
    c.fillStyle = '#e5e4e7'
    c.fillRect(0, 0, w, h)
    // Smooth shallow dimples and the panel seams share a single map.
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < 9; i++) {
        const x = 51 + i * 116, y = j * 102 + 51
        const r = 19 + 16 * (1 + Math.cos(i * 4.6 + j * 2)) / 2
        const g = c.createRadialGradient(x, y - 14, 0, x, y, r + 13)
        g.addColorStop(0, '#ffffff')
        g.addColorStop(.52, '#fdf9ee')
        g.addColorStop(.76, '#bab9c0')
        g.addColorStop(1, '#cacad000')
        c.fillStyle = g
        c.fillRect(x - 52, y - 54, 104, 108)
      }
    }
    c.fillStyle = '#79777d90'
    for (let x = 108; x < w; x += 116) c.fillRect(x, 0, 1, h)
    for (let y = 103; y < h; y += 102) c.fillRect(0, y, w, 1)
  })
}

function lobbyCeiling(k) {
  const { w, d, box, drum } = k
  // Preserve the high sight line from the entry into the balloon bay.
  box(0, lip - .086, (d + lobby) / 2, 2 * w, .172, d - lobby, black)
  k.profile('Lantern', 'diffuser', lantern(), lightSheet())(0, 3.316, 4.82, '#ffffff')
  for (const s of sides) {
    for (const z of [3.48, 6.21])
      box(3.27 * s, 3.43, z, .04, .26, .04, trim, 'metal')
    box(0, 3.427, 4.87 + .52 * s, 4.92, .256, .094, '#444245', 'metal')
    box(s * 1.86, 3.294, 4.87, .074, .086, 1.17, trim, 'metal')
  }
  for (let i = 0; i < 5; i++)
    drum(0, 3.53 - i * .032, 4.87, 1.13 - i * .2, .049, 1.13 - i * .2, trim, 'metal')
}

// The metal gallery rail returns across the end. The inside corners
// share their end posts. Short pickets stay in a single opaque batch.
function rail(f, width) {
  const count = Math.ceil(width / .149)
  f.box(0, 4.8, 0, width, .057, .073, '#878275', 'metal')
  f.box(0, 3.854, 0, width, .033, .037, trim, 'metal')
  for (let i = 0; i < count; i++) {
    const post = i % 9 === 0 ? .041 : .016
    f.box(-width / 2 + width * i / count, 4.255, 0, post, 1.079, post, trim, 'metal')
  }
}

function labDeck(k) {
  const { box, w, d, h } = k
  const middle = (lobby + back) / 2
  const length = lobby - back
  const width = w - edge
  const floor = .222
  const y = lip - floor / 2
  box(0, y, (back - d) / 2, w * 2, floor, d + back, lime)
  rail(k.fixture(0, back, 0), edge * 2)
  for (const s of sides) {
    box(s * (edge + width / 2), y, middle, width, floor, length, lime)
    rail(k.fixture(s * edge, middle, -s * Math.PI / 2), length)
    if (s > 0) box(edge, 4.255, lobby, .041, 1.079, .041, trim, 'metal')
    box(s * (w - .03), (h + lip) / 2, -2.84, .09, h - lip, d + lobby, lime)
    // A lit return behind frosted clerestory panels. No guessed rooms.
    for (const z of [-5.19, -1.93, .55]) {
      const f = k.fixture(s * (w - .089), z, -s * Math.PI / 2)
      const breadth = z > 0 ? 1.72 : 2.84
      f.box(0, 5.37, 0, breadth, 1.63, .052, '#607272')
      for (let i = -1; i <= 1; i++) {
        const x = i * breadth / 3
        f.box(x, 5.38, .047, breadth / 3 - .05, 1.51, .036, i ? '#88a2a5' : '#748989', 'metal')
      }
      for (const sign of sides)
        f.box(0, 5.37 + sign * .8, .059, breadth + .12, .09, .1, trim, 'metal')
      f.box(0, 4.52, .09, breadth + .17, .07, .19, '#ece5ce')
    }
    box(s * 1.73, h - .13, middle, .086, .26, 5.72, black, 'metal')
    for (let i = -2; i <= 2; i++) {
      const z = middle + i * 1.19
      k.drum(s * 1.73, h - .311, z, .218, .267, .218, black, 'metal')
      k.drum(s * 1.73, h - .445, z, .174, .018, .174, '#fff2d5', 'light')
    }
  }
  box(0, (h + lip) / 2, -d + .023, 2 * w - .16, h - lip, .057, lime)
  box(0, h - .054, middle, 8.04, .114, length, '#464643')
  box(0, (h + lip) / 2, lobby + .042, 2 * w, h - lip, .09, lime)
}

function viewingBay(k) {
  const { w, h, d } = k
  // Segment the wall so the observation pane has depth from either end.
  const f = k.fixture(w, 0, -Math.PI / 2)
  const a = -4.2, b = .625, bottom = .935, top = 2.333
  const span = b - a, center = (a + b) / 2, y = (top + bottom) / 2
  function strip(l, r, low, high) {
    f.box((l + r) / 2, (low + high) / 2, -.1, r - l, high - low, .2, '#bbc79b')
  }
  strip(-d, a, 0, h)
  strip(b, d, 0, h)
  strip(a, b, 0, bottom)
  strip(a, b, top, h)
  for (const z of [a, b]) {
    f.box(z, y, .018, .086, top - bottom, .133, trim, 'metal')
    f.box(z, y, -.691, .092, top - bottom, 1.056, '#dcd9bf')
  }
  for (const level of [bottom, top]) {
    f.box(center, level, .027, span + .105, .09, .149, trim, 'metal')
    f.box(center, level, -.693, span - .092, .095, 1.06, '#eee9d4')
  }
  f.box(center, y, .019, span - .073, top - bottom - .073, .021, '#b1d5dd', 'glass')
  f.box(center, y, -1.22, span + .1, top - bottom + .12, .09, '#baa995', 'wood')
  f.box(center, 1.005, -.68, span, .063, 1.01, '#d1d3c1')
  f.box(center, top - .065, -.72, span - .25, .045, .25, '#fff7d4', 'light')
  // A low bench and the monitor visible through the observation glazing.
  f.box(center - .61, 1.19, -.75, .078, .35, .16, black, 'metal')
  f.box(center - .61, 1.42, -.72, .76, .475, .074, '#393938')
  f.box(center - .61, 1.42, -.674, .715, .423, .021, '#262930', 'metal')
}

export function galleryShell(k) {
  lobbyCeiling(k)
  labDeck(k)
  viewingBay(k)
  // Red calligraphy belongs under the white lobby lantern. The lower
  // half of the lab wall beyond it carries horizontal green bands.
  k.panel(-k.w + .056, 1.78, 4.745, 5.69, 3.52,
    painted(1024, 640, c => {
      c.fillStyle = '#e3dcd5'
      c.fillRect(0, 0, 1024, 640)
      c.fillStyle = '#b84159'
      c.font = 'italic 875px "Times New Roman", serif'
      c.fillText('gal', 30, 650, 982)
      c.strokeStyle = '#b84159'
      c.lineWidth = 2.5
      c.beginPath()
      c.moveTo(412, 628)
      c.bezierCurveTo(320, 83, -35, 127, 30, 363)
      c.moveTo(693, 618)
      c.bezierCurveTo(673, 419, 892, 341, 924, 624)
      c.stroke()
    }), Math.PI / 2)
  k.panel(-k.w + .028, 1.8, -2.87, 9.46, 3.32,
    painted(512, 256, c => {
      const fill = c.createLinearGradient(0, 0, 0, 256)
      for (const [i, ink] of ['#978f57', '#c0bc78', '#b1c58c', '#d2ce9a', '#94b998', '#a0b783'].entries())
        fill.addColorStop(i / 5, ink)
      c.fillStyle = fill
      c.fillRect(0, 0, 512, 256)
    }), Math.PI / 2)
  for (const s of sides) {
    for (const z of [-5.64, .23, 5.72]) {
      k.box(4.28 * s, k.h / 2, z, .58, k.h, .58, '#a7a091')
      k.solid(4.28 * s, z, .58, .58)
    }
  }
}

export function graphicFloor(c) {
  c.fillStyle = '#f1ede5'
  c.fillRect(-5.8, lobby, 11.6, 7.6 - lobby)
  c.strokeStyle = '#b0455959'
  c.lineWidth = .024
  for (const z of [2.46, 5.47]) {
    c.beginPath()
    c.moveTo(-5.8, z)
    c.bezierCurveTo(-1.16, z - 1.34, -.36, z + 2.22, -5.8, z + 1.49)
    c.stroke()
  }
}
