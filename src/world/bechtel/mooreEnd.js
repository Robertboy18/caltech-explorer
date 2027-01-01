import { graphite } from '../grounds/commons'
import { studyFrame as opening } from './mooreLinkPlan'

// South end of the Bechtel wing beside Moore Walk, from the walking tour of
// 29 March 2024 (eEnDLCdxopk, 1208 s). Plan positions are campus x and heights
// are above the building base. Depths, blade spacing and seams are estimates.
const origin = 107.89
const wall = { left: 100.46, right: 115.32, top: 12.25 }
const panel = { left: 102.5, right: 106.1, foot: .4 }
const metal = '#343537',
  concrete = '#a6a39b',
  seam = '#928f87'

// Glow behind each light, west to east. All stay brighter than the head.
const rows = [
  [4.9, [.31, .38, .34, .47, .42, .36]],
  [8.44, [.44, .35, .4, .32, .46, .39]],
]
const rise = 2.2, shade = .26

export function mooreEnd(b, face) {
  const sheet = (l, r, lo, hi, out, tint, ...light) => {
    const corner = (x, v) => face.pt(x - origin, v, out)
    b.quad(corner(l, lo), corner(r, lo), corner(r, hi), corner(l, hi), tint, ...light)
  }
  const block = (l, r, lo, hi, back, out, tint) =>
    face.box((l + r) / 2 - origin, (lo + hi) / 2, (back + out) / 2, r - l, hi - lo, out - back, tint)
  concreteFace(sheet, block)
  sunScreen(b, face, sheet, block)
}

function concreteFace(sheet, block) {
  // The joints stop at the raised panel, which is blank in the tour.
  const half = .013, out = .016
  for (const [v, start] of [[3.67, panel.right], [7.34, opening.right]])
    for (const [l, r] of [[wall.left, panel.left], [start, wall.right]])
      sheet(l, r, v - half, v + half, out, seam)
  const pour = (x, lo, hi) => sheet(x - .008, x + .008, lo, hi, out, seam)
  pour((opening.left + opening.right) / 2, 0, 3.67 - half)
  for (const [lo, hi] of [[0, 3.67 - half], [3.67 + half, 7.34 - half], [7.34 + half, wall.top]])
    pour((opening.right + wall.right) / 2, lo, hi)
  // Below the screen the panel tucks 10 cm under its west jamb.
  block(panel.left, panel.right, panel.foot, opening.foot, -.02, .07, concrete)
  block(panel.left, opening.left, opening.foot, opening.head, -.02, .07, concrete)
  sheet(panel.left, panel.right, panel.foot - .1, panel.foot, out, '#222329')
}

// The wall behind is solid. A proud frame around shallow glass gives the
// inset its depth without cutting the mass.
function sunScreen(b, face, sheet, block) {
  const { left, right, foot, head } = opening
  const l = left + .09, r = right - .09, sill = foot + .12, cap = 10.78
  sheet(l, r, sill, cap, .04, graphite)
  block(left, right, foot, sill, -.02, .19, metal)
  block(left, right, cap, head, -.02, .19, metal)
  block(left, l, sill, cap, -.02, .19, metal)
  block(r, right, sill, cap, -.02, .19, metal)
  const joint = i => l + i * (r - l) / 6
  for (let i = 1; i < 6; i++)
    block(joint(i) - .0225, joint(i) + .0225, sill, cap, .03, .125, metal)
  for (const [base, glows] of rows) {
    const top = base + rise
    // Same screened glass finishes as the study bay. The dark head picks up
    // the warm soffit reflection by day and a dim glow after sunset.
    glows.forEach((glow, i) =>
      sheet(joint(i), joint(i + 1), base, top - shade, .085, '#656965', .72, glow, false))
    sheet(l, r, top - shade, top, .085, '#262727', .72, .17, false)
    for (let i = 0; i < 10; i++) blade(b, face, l, r, base + .11 + i * .22)
  }
}

// Front, top and underside. The jambs hide both ends, and the back faces
// the opaque glass.
function blade(b, face, l, r, v) {
  const lo = v - .0175, hi = v + .0175, back = .115, out = .18
  const edge = (h, d) => [face.pt(l - origin, h, d), face.pt(r - origin, h, d)]
  const strip = ([a, c], [d, e]) => b.quad(a, c, e, d, metal)
  strip(edge(lo, out), edge(hi, out))
  strip(edge(hi, out), edge(hi, back))
  strip(edge(lo, back), edge(lo, out))
}
