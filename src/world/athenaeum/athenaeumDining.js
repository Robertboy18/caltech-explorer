import { ExtrudeGeometry, Shape } from 'three'
import { bronze, circle, gardenWindow, pool, sides } from '../../interiors/roomDetails'
import { painted } from '../../interiors/roomKit'
import { table } from '../../interiors/roomFurniture'
import { courtGlass } from '../../interiors/courtGlass'
import { damask, tapestry } from './diningHangings'

const pi = Math.PI
const walnut = '#512c22'
const gilt = '#bf9b60'

// The club's Main Dining Room photograph (image 100004778) has five
// lunettes across the end and a pale coffer over each. The 2004 campus
// photograph predates the damask. Bay depth and stencil designs are estimates.
function lunettes(n) {
  // Paint each wall at once. Separate planes per arch would multiply draws.
  return painted(n * 192, 120, (g, w, h) => {
    // Gilt ground between the arches, close to the lit ceiling above it.
    g.fillStyle = '#b8954f'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < n; i++) {
      const x = i * 192 + 96
      const color = ['#866153', '#843e37', '#715843', '#555f79', '#7a353d'][i % 5]
      for (const [r, hue] of [[96, '#705446'], [93, '#f2d8a5'], [89, '#a5794d'], [86, '#5c2d29']])
        circle(g, x, 105, r, hue)
      pool(g, x, 85, 76, 63, '#ad4d47a8')
      for (let a = .045; a < pi; a += .054)
        circle(g, x + 91 * Math.cos(a), 105 - 91 * Math.sin(a), 1.3, '#825f38')
      circle(g, x, 64, 35, '#ae8555')
      circle(g, x, 64, 33, color)
      for (let j = 0; j < 12; j++) {
        const a = j * pi / 6
        circle(g, x + 23 * Math.cos(a), 64 + 23 * Math.sin(a), 3, '#d7b575')
      }
      for (let j = 0; j < 6; j++) {
        const a = j * pi / 3 + i * pi / 6
        circle(g, x + 9 * Math.cos(a), 64 + 9 * Math.sin(a), 6, '#c69d69')
      }
      circle(g, x, 64, 6, '#f4d495')
    }
    g.fillStyle = '#474a5f'
    g.fillRect(0, 102, w, 18)
    for (let x = 8; x < w; x += 16) circle(g, x, 111, 2.1, '#c9ae72')
  })
}

// Baked once into the floor along with table and chair contacts.
function rug(c, w, d) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 96
  const g = tile.getContext('2d')
  for (const x of [0, 48, 96]) for (const y of x === 48 ? [48] : [0, 96]) {
    for (let i = 0; i < 8; i++) {
      const a = i * pi / 4
      g.save()
      g.translate(x, y)
      g.rotate(a)
      g.fillStyle = '#30182555'
      g.beginPath()
      g.moveTo(12, 0)
      g.bezierCurveTo(20, -12, 29, -6, 33, 0)
      g.bezierCurveTo(29, 6, 20, 12, 12, 0)
      g.fill()
      g.fillStyle = '#b99b6838'
      g.fillRect(20, -2, 9, 4)
      g.restore()
    }
    circle(g, x, y, 14, '#a366425f')
    circle(g, x, y, 8, '#4b1822b9')
  }
  c.save()
  const scale = .009
  c.scale(scale, scale)
  c.fillStyle = c.createPattern(tile, 'repeat')
  c.fillRect(-w / scale, -d / scale, 2 * w / scale, 2 * d / scale)
  c.restore()
}

// A gilt flower set in the middle of each bay, a little proud of the panel.
function bloom() {
  const path = new Shape()
  const n = 96
  for (let i = 0; i <= n; i++) {
    const a = i * 2 * pi / n
    const r = .215 + .075 * Math.abs(Math.sin(a * 4))
    path[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a))
  }
  // Extruded downwards from the panel once laid flat.
  return new ExtrudeGeometry(path, { depth: .05, bevelEnabled: false }).rotateX(pi / 2)
}

// One bay to a lunette. The gilded bays in the June 2026 view step in twice
// around a flower, between deep ribs. Widths, drops and colours are estimates.
function coffers(k) {
  const { box, w, d, h } = k
  const span = 2 * w / 5, depth = 2 * d / 7
  for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) {
    const x = i * span, z = j * depth
    box(x, h - .045, z, span - .04, .1, depth - .04, '#ffec94')
    for (const [inset, drop, width, thick, color, finish] of [
      [.3, .13, .13, .085, '#c99a42', 'matte'],
      [.39, .185, .045, .03, '#ffe59a', 'metal'],
      [.68, .12, .065, .05, '#e4b452', 'matte'],
    ]) {
      for (const s of sides) {
        box(x, h - drop, z + s * (depth / 2 - inset), span - 2 * inset + width, thick, width, color, finish)
        box(x + s * (span / 2 - inset), h - drop, z,
          width, thick - .006, depth - 2 * inset - width, color, finish)
      }
    }
  }
  for (const [width, drop, color, finish] of [
    [.36, .17, '#b48434', 'matte'], [.24, .28, '#f2cb70', 'matte'], [.11, .34, '#dcab4c', 'metal'],
  ]) {
    for (let i = 0; i <= 5; i++)
      box(i * span - w, h - drop / 2, 0, width, drop, d * 2, color, finish)
    for (let j = 0; j <= 7; j++)
      box(0, h - drop / 2, j * depth - d, w * 2, drop - .008, width, color, finish)
  }
  // Profiled after the first metal parts so they share one lit material.
  const flower = k.profile('Ceiling flower', 'metal', bloom())
  for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) {
    const x = i * span, z = j * depth
    k.drum(x, h - .124, z, .5, .072, .5, '#b48737')
    flower(x, h - .16, z, '#f4c85c')
    k.oval(x, h - .22, z, .19, .11, .19, '#ffeaa0', 'metal')
  }
  for (let i = 1; i < 5; i++) for (let j = 1; j < 7; j++)
    k.drum(i * span - w, h - .345, j * depth - d, .2, .05, .2, '#e9bc5c', 'metal')
}

function vault(k) {
  const { box, w, d, h } = k
  coffers(k)
  const ends = lunettes(5), returns = lunettes(7), paper = damask()
  const murals = []
  for (const s of sides) {
    const flank = k.fixture(s * (w - .025), 0, -s * pi / 2)
    murals.push(flank.panel(0, 2.46, 0, d * 2, 4.72, paper))
    for (const [wall, width, texture] of [
      [flank, d * 2, returns],
      [k.fixture(0, s * (d - .025), s < 0 ? 0 : pi), w * 2, ends],
    ]) {
      murals.push(wall.panel(0, 5.691, .019, width, 1.898, texture))
      wall.box(0, 4.762, .062, width, .122, .201, gilt)
      wall.box(0, 5.023, .069, width, .078, .222, '#e3bf83')
      wall.box(0, 4.676, .023, width, .055, .16, '#936734')
    }
    // Side drapery and panelled leaves stay on the original closed wall.
    for (const z of [-6.59, 6.59]) {
      flank.box(z, 2.07, .035, 2.25, 4.14, .13, '#382921')
      flank.box(z, 4.135, .124, 2.92, .099, .21, gilt, 'metal')
      for (const r of sides) {
        for (let i = 0; i < 4; i++)
          flank.drum(z + r * (1.019 + .098 * i), 2.073, .128, .147, 4.131, .173,
            i % 2 ? '#6b4628' : '#977441', 'upholstery')
      }
    }
    // The tapestry takes the middle of the left wall. The door is opposite.
    if (s < 0) {
      murals.push(flank.panel(0, 2.72, .06, 5.4, 3.38, tapestry(k.random)))
      flank.box(0, 4.49, .09, 5.72, .055, .07, gilt, 'metal')
      for (const r of sides) flank.drum(2.9 * r, 4.49, .09, .1, .14, .1, gilt, 'metal')
      continue
    }
    flank.box(0, 1.364, .058, 2.448, 2.728, .18, '#422d22')
    for (const r of sides) {
      flank.box(.563 * r, 1.302, .166, 1.105, 2.604, .089, walnut, 'wood')
      for (const y of [.543, 1.741])
        flank.box(.563 * r, y, .205, .865, y < 1 ? .752 : 1.323, .064, '#693b2a', 'wood')
    }
  }
  return day => {
    for (const mesh of murals) mesh.material.color.setScalar(.56 + .44 * day)
  }
}

// A single thin solid profile for all 96 vase-shaped chair splats. Side
// uprights continue down as legs. The open backs are visible across tables.
function splat() {
  const side = [[.084,.447], [.042,.583], [.088,.766], [.095,.824], [.055,.883], [.063,.941]]
  const path = new Shape()
  path.moveTo(-side[0][0], side[0][1])
  for (const [x,y] of side) path.lineTo(x, y)
  for (const [x,y] of side.reverse()) path.lineTo(-x, y)
  return new ExtrudeGeometry(path, { depth: .024, bevelEnabled: false }).translate(0, 0, -.224)
}

function dinner(k, x, z, back) {
  table(k, x, z, 1.75, 1.75, .76, '#faf5ed', true)
  k.cone(x, .42, z, 1.98, .728, 1.98, '#f8ebe2')
  for (let i = 0; i < 6; i++) {
    const a = (i + .5) * pi / 3, yaw = pi + a
    const u = x + 1.195 * Math.sin(a), v = z + 1.195 * Math.cos(a)
    const f = k.fixture(u, v, yaw)
    f.solid(0, 0, .49, .49, true, .97)
    k.seats.push({ x: u, z: v, y: 1.19, yaw: pi - yaw })
    f.rounded(0, .45, 0, .48, .08, .48, '#a2633b', 'upholstery')
    f.box(0, .401, 0, .471, .05, .47, walnut, 'wood')
    for (const s of sides) {
      f.box(.196 * s, .2, .193, .035, .4, .035, walnut, 'wood')
      f.box(.196 * s, .47, -.211, .035, .94, .035, walnut, 'wood')
    }
    f.box(0, .923, -.21, .466, .072, .05, walnut, 'wood')
    back(u, 0, v, walnut, yaw)
    f.drum(0, .799, .565, .25, .032, .25, '#faf6ee')
    f.box(-.171, .791, .569, .071, .018, .207, '#a36b4d', 'upholstery')
    f.box(.17, .788, .575, .015, .012, .198, '#d6cabe', 'metal')
  }
  k.drum(x, .909, z, .114, .25, .114, bronze, 'metal')
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * pi / 5
    k.oval(x + .062 * Math.sin(a), 1.044, z + .062 * Math.cos(a), .094, .118, .108, '#f2dcb0')
  }
}

// The three stays run from the shade rim to a common fitting below the ceiling.
function pendant(k, x, z) {
  const rim = 4.15, hook = 5.51, r = .55
  k.drum(x, (hook + k.h) / 2, z, .034, k.h - hook, .034, bronze, 'metal')
  k.drum(x, hook, z, .119, .16, .119, gilt, 'metal')
  k.drum(x, rim, z, 1.27, .113, 1.27, bronze, 'metal')
  k.oval(x, rim - .1, z, 1.186, .465, 1.186, '#fff2d9', 'light')
  k.drum(x, rim - .346, z, .153, .09, .153, bronze, 'metal')
  for (let j = 0; j < 3; j++) {
    const a = j * 2 * pi / 3
    k.drum(x + r / 2 * Math.sin(a), (hook + rim) / 2, z + r / 2 * Math.cos(a),
      .023, Math.hypot(hook - rim, r), .023, bronze, 'metal', a, -Math.atan2(r, hook - rim))
  }
}

export function athenaeum(k) {
  const { box, d } = k
  const light = vault(k)
  const back = k.profile('Dining splat', 'wood', splat())
  for (const s of sides) {
    for (const z of [-6, 0, 6]) pendant(k, 3.12 * s, z)
    for (let j = 0; j < 4; j++)
      for (const x of [2.04, 5.6]) dinner(k, s * x, -6.56 + 4.28 * j, back)
  }
  gardenWindow(k, 0, -d + .086, 0, 3.67, .13, 4.48, 6, '#47352a', 7, courtGlass('lawn'))
  box(0, 4.49, -d + .25, 4.65, .225, .334, gilt)
  box(0, 4.633, -d + .238, 4.93, .068, .389, '#e3bf86')
  for (const s of sides) {
    box(3.78 * s, 2.58, -d + .134, .096, 1.02, .284, bronze)
    k.oval(3.78 * s, 3.078, -d + .264, .783, .217, .447, '#fff1bd', 'light')
    for (let j = 0; j < 5; j++)
      k.drum(s * (1.79 + j * .111), 2.235, -d + .26, .157, 4.442, .206,
        j % 2 ? '#987553' : '#76512d', 'upholstery')
  }
  return { spawn: { x: 0, z: 8.37, pitch: .152 }, light, paint: c => rug(c, k.w, d) }
}
