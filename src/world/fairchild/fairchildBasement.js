import { LatheGeometry, Vector2 } from 'three'
import { lowerWindows } from './fairchildPlan'
import { monitor, oakDesk, printer, readingChair, stack, taskChair } from './fairchildFittings'
import { bench } from '../../interiors/roomFurniture'

const sides = [-1, 1],
  pi = Math.PI
const plaster = '#e4ddcd',
  trim = '#776659',
  dark = '#373f41',
  oak = '#9d6943'

// Only the projection under the terrace has a sightline to the lawn.
// Omit the upper floor's door openings and every below-grade window.
export function lowerEnvelope(frame, h) {
  const { box, at, aperture } = frame
  const { wall, edge, width, centers, sill, top } = lowerWindows
  const extension = wall - 7.48
  box(-7.48, h / 2, 0, 0.2, h, 42, plaster)
  for (const s of sides) {
    box(7.48, h / 2, (s * (21 + edge)) / 2, 0.2, h, 21 - edge, plaster)
    box(7.48 + extension / 2, h / 2, s * edge, extension + 0.2, h, 0.198, plaster)
  }
  // Warm wall lights along the computer bay in the library's basement photo.
  for (const x of [8.17, 10.76]) {
    const z = -edge + 0.172
    box(x, 2.042, z, 0.217, 0.397, 0.129, '#fff0c6', 'light')
    for (const s of sides) box(x, 2.042 + s * 0.205, z, 0.236, 0.022, 0.15, trim, 'metal')
  }
  box(7.48 + extension / 2, h + 0.08, 0, extension + 0.2, 0.16, 2 * edge, plaster)
  const f = at(wall, 0, -pi / 2)
  f.box(0, sill / 2, 0, 2 * edge, sill, 0.2, plaster)
  f.box(0, sill, 0.085, 2 * edge, 0.056, 0.292, trim)
  f.box(0, (h + top) / 2, 0, 2 * edge, h - top, 0.2, plaster)
  f.box(0, 0.082, 0.11, 2 * edge, 0.164, 0.031, trim)
  for (const z of centers) {
    aperture(wall, z, width, sill, top)
    f.box(z, (top + sill) / 2, 0, width, top - sill, 0.054, '#b9cdd2', 'glass')
    f.box(z, (top + sill) / 2 + 0.35, 0.041, width, 0.066, 0.11, dark)
  }
  for (const z of [-4.62, -1.55, 1.55, 4.62])
    f.box(z, (top + sill) / 2, 0, 0.237, top - sill, 0.242, dark)
}

export function lowerAisles(frame, h) {
  const { box, solid, at, sign } = frame
  // Hatched areas beyond the east return are left closed. West of
  // the stair are two open study bays, then journals and folios.
  for (const [x, z, w, d] of [
    [5.79, 9.854, 3.312, 10.086],
    [4.97, 17.89, 4.96, 6.142],
  ]) {
    box(x, h / 2, z, w, h, d, plaster)
    solid(x, z, w, d, false)
  }
  for (const z of [6.755, 12.522]) {
    const f = at(4.09, z, -pi / 2)
    f.box(0, 1.09, 0, 1.117, 2.18, 0.152, dark)
    f.box(0, 1.064, 0.07, 1.036, 2.128, 0.076, oak, 'wood')
    f.box(0.361, 1.044, 0.15, 0.146, 0.047, 0.053, trim, 'metal')
  }
  sign(at(-0.12, 13.53), 'Journals', 0, 1.65, 0.054, 1.21)
  for (const x of [-5.76, -2.24, 0.523, 3.18, 6.06]) {
    for (let j = 0; j < 14; j++) {
      const z = -16.27 + j * 2.663
      if (
        (Math.abs(x) < 2.25 && z > 4.16 && z < 13.53) ||
        (x > 4.11 && z > 4.16) ||
        (x > 2.49 && z > 14.9)
      )
        continue
      box(x, h - 0.041, z, 0.413, 0.084, 1.728, '#fff7e2', 'light')
    }
  }
  for (const x of [8.59, 10.94])
    for (const z of [-2.611, 0, 2.611]) box(x, h - 0.041, z, 0.421, 0.084, 1.73, '#fff7e2', 'light')
  for (let j = -8; j <= 8; j++) box(j * 0.877, h - 0.025, 0, 0.019, 0.03, 42, '#b7ae9d')
  for (let j = -11; j <= 11; j++) box(0, h - 0.025, j * 1.762, 14.9, 0.03, 0.018, '#b7ae9d')
}

function terminals(k, frame, x, z, n, yaw) {
  const step = 1.15,
    sign = Math.cos(yaw)
  oakDesk(k, x, z, n * step, 0.803, false)
  for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) / 2) * step
    monitor(frame.at(u, z - 0.111 * sign, yaw), 0, 0.794, 0)
    taskChair(k, u, z + 0.789 * sign, pi - yaw)
  }
}

// The seat dips in the middle. Break up the rim with shallow folds, leaving
// the base flat. Its position beside the two oak desks is estimated.
function beanbag(k, x, z) {
  const profile = [
    [0, 0],
    [0.443, 0],
    [0.604, 0.078],
    [0.693, 0.239],
    [0.703, 0.372],
    [0.65, 0.524],
    [0.527, 0.641],
    [0.372, 0.677],
    [0.283, 0.603],
    [0.217, 0.454],
    [0.124, 0.409],
    [0, 0.397],
  ].map(([r, y]) => new Vector2(r, y))
  const geometry = new LatheGeometry(profile, 36)
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      y = p.getY(i),
      v = p.getZ(i)
    const angle = Math.atan2(u, v)
    const fold = Math.cos(9 * angle + 3 * y) + 0.6 * Math.sin(15 * angle - y)
    const scale = 1 + 0.035 * y * fold
    p.setXYZ(i, u * scale, y * (1 + 0.256 * v - 0.127 * u * fold), v * scale * 0.912)
  }
  geometry.computeVertexNormals()
  k.profile('Fairchild beanbag', 'matte', geometry)(x, 0, z, '#425375')
  k.solid(x, z, 1.272, 1.174, false)
  k.beanbag = { x, z }
  k.seats.push({ x, z, y: 1.14, yaw: 0 })
}

export function lowerStudy(k, frame) {
  // Follow the shelf breaks and call number ranges on the Library plan.
  for (const s of sides) {
    for (let i = 0; i < 7; i++) stack(k, s * 3.758, -14.312 + i * 1.686, 0, 6.268)
    stack(k, s * 2.947, -2.63, 0, 4.03, s < 0)
    for (const z of [-14.312, -9.254, -4.196]) {
      const f = frame.at(0.622 * s, z, (-s * pi) / 2)
      frame.sign(f, s < 0 ? 'QA3 – QC614' : 'QC614 – QC998', 0, 1.468, 0.076, 0.604, 0.125)
    }
  }
  printer(k, -6.685, 2.778, pi / 2)
  frame.sign(frame.at(-7.301, 2.714, pi / 2), 'Printer', 0, 1.855, 0.095, 1.208)
  for (const z of [4.949, 10.08]) stack(k, -5.605, z, 0, 3.282, true)
  for (const z of [7.52, 12.711]) {
    oakDesk(k, -5.621, z, 1.34, 1.791, false)
    for (const s of sides)
      for (const a of sides) readingChair(k, -5.621 + s * 0.966, z + a * 0.471, (-s * pi) / 2)
  }
  for (const [x, group] of [
    [-5.648, 'Journals'],
    [-0.091, 'Folios'],
  ]) {
    for (let i = 0; i < 4; i++) stack(k, x, 16.284 + i * 1.31, 0, 3.923)
    frame.sign(frame.at(x, 15.87, pi), group, 0, 1.513, 0.027, 1.14)
  }
  for (const z of [-0.82, 1.048]) {
    oakDesk(k, 2.929, z, 1.337, 1.79, false)
    for (const t of sides) {
      readingChair(k, 1.988, z + t * 0.448, pi / 2)
      taskChair(k, 3.87, z + t * 0.448, -pi / 2, '#c3ad90', true)
    }
  }
  terminals(k, frame, 10.17, -3.95, 2, 0)
  terminals(k, frame, 9.133, 3.942, 3, pi)
  terminals(k, frame, -2.045, 0.043, 2, 0)
  terminals(k, frame, -2.045, -0.828, 2, pi)
  for (const z of [-1.196, 0.209]) {
    monitor(frame.at(-6.917, z, pi / 2), 0, 0.793, 0)
    oakDesk(k, -6.827, z, 0.751, 1.297, false)
    taskChair(k, -6.077, z, -pi / 2)
  }
  for (const s of sides) {
    bench(k, 10.856, s * 0.679, 1.072, -pi / 2, '#62787b', 1)
    bench(k, 6.692, -1.78 + s * 0.645, 1.072, pi / 2, '#b7ad84', 1)
    bench(k, -6.666, -18.96 + s * 0.71, 1.121, pi / 2, '#8d6e5c', 1)
  }
  beanbag(k, 5.393, 0.819)
}
