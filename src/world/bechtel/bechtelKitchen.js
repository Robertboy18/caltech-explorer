import { sides, steel } from '../../interiors/roomDetails'
import { timber } from './bechtelFixtures'

const pale = '#e6dfd2'
const midnight = '#293138'

// The dark tile continues into the open shelf above the cupboards in the
// ZGF kitchen views. Keep the strips in the existing wall material batches.
function chevron(f) {
  for (let i = 0; i < 22; i++) {
    const x = -1.263 + .156 * i, angle = i % 2 ? -.69 : .69
    for (let j = 0; j < 5; j++)
      f.box(x, 1.018 + j * .099, .08, .202, .01, .008, '#3a3b3f', 'matte', 0, 0, angle)
    if (i < 18) for (let j = 0; j < 4; j++)
      f.box(x, 2.283 + j * .083, .08, .202, .009, .008, '#3e4041', 'metal', 0, 0, angle)
  }
}

// Keep the returns within the existing run, including the open ends.
function niche(f) {
  const maple = '#f9dfb1'
  f.box(.37, 2.397, .056, 3.445, .448, .046, '#575659', 'metal')
  f.box(.37, 2.185, .215, 3.447, .034, .401, maple, 'wood')
  f.box(0, 2.755, .301, 4.317, .27, .58, maple, 'wood')
  f.box(0, 2.965, .294, 4.316, .15, .564, midnight)
  for (const s of sides) {
    f.box(-1.753 + s * .194, 2.33, .342, .38, .567, .674, '#e6e8e2')
    f.box(-1.753 + s * .024, 2.21, .692, .044, .089, .034, steel)
    f.drum(.038 + s * .92, 2.615, .333, .081, .012, .081, '#ffefc4', 'light')
  }
  for (const x of [1.478, 2.11])
    f.box(x, 2.404, .213, .037, .434, .4, maple, 'wood')
  for (let i = 0; i < 4; i++)
    f.drum(1.79, 2.218 + i * .032, .233, .242, .032, .242, '#f4f2e7')
  f.drum(-.735, 2.267, .244, .143, .132, .143, '#73694e')
  for (const s of sides)
    f.oval(-.735 + .024 * s, 2.369, .24, .069, .165, .044, '#77853f', 'matte', 0, 0, s * .51)
}

// Split the carcass and counter around the existing wall sink. The bowl
// and ribbed draining area are estimates within its original 77 cm run.
function worktop(f, color) {
  const left = .989, right = 1.337, back = .201, front = .563
  const center = (left + right) / 2, span = right - left
  const porcelain = '#bec2c4'
  f.box(0, .385, .314, 4.248, .768, .589, color)
  for (const [y, h, w, v0, v1, tint] of [
    [.8125, .087, 2.124, .0195, .6085, color],
    [.897, .082, 2.131, .0085, .6675, pale],
  ]) {
    const v = (v0 + v1) / 2
    f.box((left - w) / 2, y, v, left + w, h, v1 - v0, tint)
    f.box((right + w) / 2, y, v, w - right, h, v1 - v0, tint)
    f.box(center, y, (back + v0) / 2, span, h, back - v0, tint)
    f.box(center, y, (front + v1) / 2, span, h, v1 - front, tint)
  }
  const steelPart = (u, y, v, w, h, d, tint = '#939999') => f.box(u, y, v, w, h, d, tint, 'metal')
  steelPart(center, .777, .382, span, .016, front - back, '#71797e')
  f.drum(center, .786, .347, .06, .004, .06, '#434d50', 'metal')
  for (const s of sides) {
    steelPart(center + s * (span / 2 - .004), .861, .382, .01, .16, .362)
    steelPart(center, .86, .382 + s * .177, span - .016, .16, .01)
    steelPart(center, .944, .382 + s * .191, span + .042, .015, .022, porcelain)
    steelPart(center + s * .183, .945, .382, .024, .019, .361, porcelain)
  }
  steelPart(1.549, .941, .382, .382, .012, .404)
  for (let i = 0; i < 7; i++)
    steelPart(1.55, .947, .232 + i * .05, .311, .008, .012, porcelain)
  const chrome = '#c0bbb4'
  f.drum(1.354, 1.092, .132, .045, .319, .045, chrome, 'metal')
  f.box((1.354 + center) / 2, 1.239, .233, .036, .032, .28, chrome, 'metal',
    Math.atan2(center - 1.354, .202))
  f.drum(center, 1.222, .334, .038, .055, .038, chrome, 'metal')
}

// The opposing kitchen photographs show a pale range with a raised
// rear control panel. Keep all fittings inside the cabinet footprint.
function range(f) {
  const x = .098
  f.box(x, .451, .645, .488, .405, .015, '#18242a', 'metal')
  f.box(x, .451, .657, .469, .393, .031, '#22292c', 'glass')
  for (let i = 0; i < 3; i++)
    f.box(x, .675 + i * .019, .645, .423, .008, .008, midnight)
  f.box(x, .941, .359, .64, .012, .536, midnight, 'metal')
  for (const s of sides) for (const t of sides)
    f.drum(x + s * .143, .956, .389 + t * .128, .18, .018, .18, '#52565b', 'metal')
  f.box(x, 1.02, .127, .628, .157, .079, '#d9d8d4', 'metal')
  f.box(x, 1.033, .168, .158, .065, .01, '#33403e')
  for (const u of [-.262, -.167, .167, .262])
    f.drum(x + u, 1.031, .183, .063, .042, .063, '#acaca9', 'metal', 0, Math.PI / 2)
}

export function kitchen(f, ground = false) {
  f.solid(0, 0.342, 4.32, 0.684)
  f.box(0, 1.51, 0.019, 4.326, 3.02, 0.038, timber, 'wood')
  f.box(0, 1.191, 0.056, 4.21, 0.68, 0.046, '#514d48')
  if (ground) {
    chevron(f)
    niche(f)
  }
  worktop(f, ground ? '#cbc5b9' : '#5c5146')
  f.box(-1.753, 1.021, 0.392, 0.781, 2.038, 0.684, '#e6e8e2', 'metal')
  f.box(-1.753, 1.513, 0.738, 0.781, 0.024, 0.014, steel)
  for (const [y, h] of [[1.184, 0.408], [1.725, 0.279]])
    f.box(-1.492, y, 0.759, 0.032, h, 0.054, '#928882', 'metal')
  for (let i = 0; i < 6; i++) {
    const x = -1.061 + i * 0.576
    const door = i === 2 ? '#dfded9' : ground ? pale : timber
    f.box(x, 0.476, 0.624, 0.565, 0.752, 0.04, door, i === 2 ? 'metal' : ground ? 'matte' : 'wood')
    f.box(x, 0.783, 0.663, 0.245, 0.023, 0.045, steel, 'metal')
    const upper = ground ? (i < 2 ? '#fffaf3' : '#fae3b7') : (i % 3 ? '#f7f5ed' : timber)
    f.box(x, 1.83, 0.197, 0.566, 0.679, 0.361, upper, 'wood')
    f.box(x + (i % 2 ? -.252 : .252), 1.663, .392, .045, .084, .034, steel)
    if (i % 2 === 0) f.box(x, 1.483, 0.289, 0.508, 0.018, 0.038, '#fff1d0', 'light')
  }
  range(f)
}
