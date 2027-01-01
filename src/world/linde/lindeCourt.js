// Laboratory 024. Its north door faces the oak and the east portal faces
// Perception. The 2022 courtyard photograph and the walking tour give the
// proportions. Heights are estimates relative to the sampled paving.
import { lindeInscription } from './lindeSigns'
import { engrave } from '../broad/broadLettering'
import { lindePatio } from './lindePatio'

const stone = '#cebda6', pale = '#e2d6c5', shade = '#988878'
const iron = '#303536', timber = '#392e2d', glass = '#40505a'

function inscription(b, pos, u, y, depth) {
  function fill(points) {
    b.quad(...points.map(([x, y]) => pos(x, y, depth)), '#484541', 1)
  }
  // Allow for the stroke overhang at the caps and feet. Retain the
  // principal name when the two smaller lines become sub-pixel detail.
  function line([text, bottom, height, width]) {
    const cap = height * .0254
    engrave(fill, text, u-width/2, width, y+bottom*.0254+cap*.04, cap*.92, false, 1)
  }
  line(lindeInscription[1])
  b.fine(() => {
    line(lindeInscription[0])
    line(lindeInscription[2])
  })
}

function casement(plane, u, sill, w, h, cols = 4) {
  const l = u - w / 2
  plane(l, sill, w, h, .018, iron)
  plane(l + .068, sill + .06, w - .136, h - .12, .032, glass)
  for (let j = 1; j < cols; j++) {
    const bar = 2 * j === cols ? .042 : .021
    plane(l + w * j / cols - bar / 2, sill, bar, h, .047, iron)
  }
  for (let j = 1; j < 5; j++)
    plane(l, sill + h * j / 5, w, j === 4 || j === 1 ? .047 : .021, .05, iron)
}

function lantern(box, plane, u, y) {
  const h = .25
  plane(u - .14, y - h / 2 - .048, .28, h + .096, .15, iron)
  box(u, y, .09, .17, h * .69, .2, iron)
  box(u, y, .26, .23, h, .2, '#fff3cf')
  for (const s of [-1, 1]) {
    box(u + s * .109, y, .36, .019, h, .03, iron)
    box(u, y + s * h / 2, .26, .286, .047, .255, iron)
  }
  box(u, y + h / 2 + .05, .26, .19, .07, .19, iron)
  box(u, y + h / 2 + .108, .26, .073, .061, .07, iron)
  box(u, y - h / 2 - .07, .26, .115, .11, .12, iron)
}

// Eight triangles around a tip. They face the side from which the ring
// runs counterclockwise.
function fan(b, tip, ring, color) {
  for (let j = 0; j < 8; j++)
    for (const p of [tip, ring(j), ring(j + 1)]) b.vertex(...p, color)
}

// The tall east lamps. Two arms carry the lobed caps, with the glass held
// between them in a cage of dark bars.
function cageLantern(b, pos, plane, box, u, y) {
  const h = .48, d = .26, rim = h / 2 - .012, green = '#435554'
  box(u, y, d, .23, h, .2, '#fff3cf')
  const ring = (scale, v) => j => {
    const r = scale * (j % 2 ? .21 : .129), t = j * Math.PI / 4
    return pos(u + r * Math.cos(t), y + v, d + r * Math.sin(t))
  }
  b.fine(() => {
    for (const s of [-1, 1]) {
      box(u, y + s * (h / 2 + .03), .1, .045, .036, .22, iron)
      for (const e of [-.05, .05]) {
        const bar = (side, v) => pos(u + s * .127, y + v, d + e + s * side * .0085)
        b.quad(bar(1, -rim), bar(-1, -rim), bar(-1, rim), bar(1, rim), iron)
      }
    }
    for (const x of [-.111, -.037, .037, .111])
      plane(u + x - .0085, y - rim, .017, 2 * rim, d + .112, iron)
    const edge = ring(1, rim), shoulder = ring(.55, h / 2 + .073)
    for (let j = 0; j < 8; j++)
      b.quad(edge(j + 1), edge(j), shoulder(j), shoulder(j + 1), green)
    fan(b, pos(u, y + h / 2 + .16, d), j => shoulder(-j), green)
    fan(b, pos(u, y + rim, d), edge, green)
    fan(b, pos(u, y - h / 2 - .11, d), ring(1, -rim), green)
  })
}

// One flower of the carved band. Four pale petals point to the corners of
// a nearly square base, with shaded notches between them.
function flower(b, pos, u, y, d, w, from = 0, facets = 8) {
  const rim = j => {
    const r = j % 2 ? 1.25 : .74, t = j * Math.PI / 4
    return pos(u + w * r * Math.cos(t), y + .1 * r * Math.sin(t), d)
  }
  for (let j = from; j < from + facets; j++) {
    b.vertex(...pos(u, y, d + .045), pale)
    for (const i of [j, j + 1]) b.vertex(...rim(i), i % 2 ? pale : shade)
  }
}

function northDoor(b, pos, plane, box, u, floor) {
  // Five lights across the transom, two by four in each dark timber leaf.
  box(u, floor + 1.33, .038, 1.89, 2.76, .082, '#262426')
  plane(u - .79, floor + 2.27, 1.58, .33, .094, glass)
  for (let i = 1; i < 5; i++)
    plane(u - .79 + .316 * i - .013, floor + 2.27, .026, .33, .11, timber)
  for (const s of [-1, 1]) {
    const x = u + .432 * s
    box(x, floor + 1.08, .105, .85, 2.24, .067, timber)
    plane(x - .31, floor + .84, .62, 1.22, .15, glass)
    plane(x - .012, floor + .84, .024, 1.22, .165, timber)
    for (let i = 1; i < 4; i++)
      plane(x - .31, floor + .84 + .305 * i, .62, .024, .167, timber)
    plane(x - .32, floor + .15, .64, .51, .148, '#201e20')
    plane(x - .29, floor + .18, .58, .45, .154, '#493b37')
    box(u + s * .075, floor + 1.16, .17, .026, .24, .085, '#98816b')
    lantern(box, plane, u + s * 1.69, floor + 2.18)
    casement(plane, u + s * 3.86, floor + .63, 1.38, 2.39)
  }
  plane(u - 1.345, floor + 2.70, 2.69, .42, .044, shade)
  for (const [w, y, d, c] of [
    [2.69, 3.12, .095, shade], [2.58, 3.065, .12, pale],
    [2.39, 2.97, .165, stone], [2.2, 2.875, .205, shade],
    [2.08, 2.815, .24, pale],
  ]) {
    const t = (w - 1.88) / 2
    for (const s of [-1, 1]) box(u + s * (.94 + t / 2), floor + y / 2, d / 2, t, y, d, c)
    box(u, floor + y - t / 2, d / 2, 1.88, t, d, c)
  }
  box(u + 1.74, floor + 1.48, .046, .42, .21, .074, '#a55030')
  box(u - 1.49, floor + 1.56, .042, .23, .23, .069, pale)
  box(u - 1.49, floor + 1.24, .042, .26, .21, .069, timber)
  inscription(b, pos, u, floor + 3.235, .032)
}

function eastPortal(b, pos, plane, box, u, floor) {
  // The east surround frames a deep shadowed reveal. The upper pilasters
  // flank a narrow carved crest.
  plane(u - 1.12, floor - .04, 2.24, 2.97, -.47, '#76604d')
  plane(u - .93, floor - .04, 1.86, 2.69, -.455, '#513f37')
  // The sampled ground drops another 20 cm behind the face of the wall.
  box(u, floor - .14, -.107, 2.24, .283, .73, '#9a7361')
  box(u, floor + 2.94, -.115, 2.24, .10, .72, shade)
  for (const s of [-1, 1]) {
    const x = u + s * 1.51
    box(u + s * 1.206, floor + 1.32, -.11, .198, 3.21, .74, stone)
    plane(u + s * 1.203 - .076, floor + .075, .152, 2.82, .269, shade)
    plane(x - .31, floor - .28, .62, 1.36, .133, stone)
    box(x, floor + .35, .184, .61, 1.28, .39, stone)
    plane(x - .228, floor + .13, .456, .68, .39, shade)
    plane(x - .19, floor + .17, .38, .60, .397, stone)
    box(x, floor + 1.015, .18, .68, .095, .44, pale)
    box(x, floor + 2.74, .153, .39, 3.37, .332, stone)
    for (let j = -2; j <= 2; j++)
      plane(x + j * .071 - .018, floor + 1.13, .036, 3.24, .33, shade)
    box(x, floor + 4.46, .19, .59, .14, .39, pale)
    box(x, floor + 4.61, .185, .47, .16, .35, stone)
    cageLantern(b, pos, plane, box, u + 2.05 * s, floor + 2.06)
  }
  box(u, floor + 3.015, .144, 2.65, .21, .315, stone)
  // Shallow relief bordering the opening, visible from the stair. The 18.6 cm
  // repeat is an estimate from the walking tour.
  b.fine(() => {
    for (let j = -6; j <= 6; j++) flower(b, pos, u + .186 * j, floor + 3.014, .308, .1)
    for (const s of [-1, 1]) for (let j = 0; j < 15; j++) {
      const at = [b, pos, u + s * 1.203, floor + .183 + .186 * j, .276, .084]
      // The pier foot covers the outer half of the lowest five.
      if (j < 5) flower(...at, s * 2, 4)
      else flower(...at)
    }
  })
  box(u, floor + 3.485, .15, 2.65, .722, .247, pale)
  box(u, floor + 3.88, .135, 2.65, .076, .313, shade)
  plane(u - 1.315, floor + 3.895, 2.63, .53, .037, stone)
  // Raking lines and the central boss under the upper casement, simplified
  // from the Linde Center's 2011 east photograph.
  for (let i = -8; i <= 8; i++) {
    const ray = (r, side) => pos(u + i * (.15 - .11 * r) + side, floor + 3.91 + .49 * r, .056)
    b.quad(ray(0, -.014), ray(0, .014), ray(1, .014), ray(1, -.014), shade)
  }
  const rim = i => pos(u + .28 * Math.cos(i * Math.PI/8), floor + 4.42 + .28 * Math.sin(i * Math.PI/8), .086)
  const center = pos(u, floor + 4.42, .194)
  for (let i = 0; i < 16; i++)
    for (const p of [center, rim(i), rim(i + 1)]) b.vertex(...p, i < 8 ? pale : shade)
  inscription(b, pos, u, floor + 3.251, .284)
}

export function lindeCourt(b, o, len, plane, wallBox, pos) {
  const [x, , z] = pos(0, 0, 0), [X, , Z] = pos(0, 0, 1)
  const north = Z < z - .99
  if (!north && X < x + .99) return false

  const box = (u, v, d, w, h, depth, color) => wallBox(u, v, w, h, d, depth, color)
  const door = north ? len / 2 : z - 140.65
  const wall = '#ede2d3'
  if (north) {
    plane(0, -4, len, o.h + 4, 0, wall)
    northDoor(b, pos, plane, box, door, 1.53 - o.base)
    box(len / 2, 5.78, .064, len, .1, .19, stone)
  } else {
    // The belt under the second storey stops at the east portal.
    plane(0, -4, door - 1.12, o.h + 4, 0, wall)
    plane(door + 1.12, -4, len - door - 1.12, o.h + 4, 0, wall)
    plane(door - 1.12, 4.56, 2.24, o.h - 4.56, 0, wall)
    eastPortal(b, pos, plane, box, door, 1.62)
    casement(plane, door, 6.41, 1.12, 1.6)
    for (const [l, r] of [[0, door - 1.735], [door + 1.735, len]])
      box((l + r) / 2, 5.78, .064, r - l, .1, .19, stone)
    // Two plain plaques north of the portal, from the walking tour. The orange
    // one is under the nearer lamp. Sizes and heights are estimates.
    box(z - 135.6, 3.12, .03, .36, .46, .05, timber)
    box(z - 138.45, 3.07, .046, .36, .21, .074, '#a55030')
    lindePatio(b, o.base)
  }
  const count = north ? 4 : 9
  for (let j = 0; j < count; j++) {
    const u = len * (j + .5) / count
    const jamb = !north && Math.abs(u - door) < 2.68
    const center = jamb ? door + Math.sign(u - door) * 3.65 : u
    if (!north) casement(plane, center, 2.25, 1.39, 2.34)
    // Preserve the estimated upper rhythm outside the photographed entry.
    casement(plane, center, 5.86, 1.19, 2.15)
    if (j < 3 || j >= count - 3) {
      for (const s of [-1, 1]) casement(plane, u + s * .69, 9.08, .68, 2.39, 2)
    } else casement(plane, u, 9.1, 1.02, 2.12, 2)
  }
  for (const [y, h, d] of [[8.5, .19, .22], [8.65, .13, .28], [11.86, .14, .16], [12, .12, .21], [12.94, .12, .14]])
    box(len / 2, y, 0, len, h, d * 2, y === 8.5 || y === 11.86 ? stone : pale)
  return true
}
