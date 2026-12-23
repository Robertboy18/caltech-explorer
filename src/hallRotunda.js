import { canopyRadius, rotunda, rotundaEave, rotundaTop } from './hallPlan'

// The lobby rotunda east of the tower: eight flat bays between broad white
// piers that widen into the canopy, each bay three panes wide with a
// transom. The canopy bows out over each bay, above a pale ledge and a dark
// plinth. The layout is seen in the 2010, 2013 and walking-tour photos.
// Heights are estimated from a camera fit of the 2010 view, +/- 0.3 m.
// The piers stay within the 14.7 m diameter of the previous drum, near the
// mapped outline. The canopy overhangs them. Heights are above the pool base.
const [cx, cz] = rotunda
const glazing = '#242625',
  white = '#eae8df',
  canopy = '#efeee8',
  bronze = '#8a8173',
  stone = '#d9d6cc',
  plinth = '#2f3033'
const bays = 8,
  turn = (2 * Math.PI) / bays,
  wall = 6.9 // Glazing radius at the piers.
const sill = 1.15,
  transom = 3.76,
  spring = 4.75,
  apex = 5.05,
  eave = rotundaEave
const flat = wall * Math.cos(turn / 2),
  half = wall * Math.sin(turn / 2)
const head = (u) => apex - (apex - spring) * (u / half) ** 2

export function hallRotunda(b, y, facade) {
  for (let k = 0; k < bays; k++) {
    // A facade turned by t faces (sin t, cos t). Bay 0 faces east.
    const angle = k * turn
    glassBay(b, facade(b, cx, y, cz, Math.PI / 2 - angle))
    pier(b, facade(b, cx, y, cz, Math.PI / 2 - angle - turn / 2))
    eaves(b, y, angle)
  }
}

function glassBay(b, { pt, box }) {
  for (let i = 0; i < 3; i++) {
    const u = half * ((2 * i) / 3 - 1),
      v = u + (half * 2) / 3
    b.quad(pt(u, sill, flat), pt(v, sill, flat), pt(v, transom, flat), pt(u, transom, flat),
      glazing)
    b.quad(pt(u, transom, flat), pt(v, transom, flat), pt(v, head(v), flat),
      pt(u, head(u), flat), glazing)
  }
  for (const u of [-half / 3, half / 3])
    box(u, (sill + head(u)) / 2, flat + 0.04, 0.07, head(u) - sill, 0.09, bronze)
  box(0, transom, flat + 0.04, 2 * half, 0.07, 0.09, bronze)
  // A white fascia closes the gap between the arched head and the canopy.
  for (let i = 0; i < 6; i++) {
    const u = half * (i / 3 - 1),
      v = u + half / 3
    b.quad(pt(u, head(u), flat + 0.12), pt(v, head(v), flat + 0.12), pt(v, eave, flat + 0.12),
      pt(u, eave, flat + 0.12), white)
    b.quad(pt(u, head(u), flat), pt(v, head(v), flat), pt(v, head(v), flat + 0.12),
      pt(u, head(u), flat + 0.12), white)
  }
  box(0, 0.955, flat + 0.2, 2 * half + 0.5, 0.39, 0.55, stone)
  box(0, 0.13, flat - 0.1, 2 * half + 0.1, 1.26, 0.4, plinth)
}

// Wider at the top, where it flares into the canopy.
function pier(b, { pt }) {
  const inner = wall - 0.15,
    outer = wall + 0.4,
    foot = 0.29,
    top = 0.48
  b.quad(pt(-foot, sill, outer), pt(foot, sill, outer), pt(top, eave, outer),
    pt(-top, eave, outer), white)
  b.quad(pt(foot, sill, outer), pt(foot, sill, inner), pt(top, eave, inner),
    pt(top, eave, outer), white)
  b.quad(pt(-foot, sill, inner), pt(-foot, sill, outer), pt(-top, eave, outer),
    pt(-top, eave, inner), white)
}

// One scallop of the roof: its edge, top and visible soffit.
function eaves(b, y, angle) {
  const steps = 8
  const at = (a, r, h) => [cx + r * Math.cos(a), y + h, cz + r * Math.sin(a)]
  for (let i = 0; i < steps; i++) {
    const [a, c] = [i, i + 1].map((j) => angle + turn * (j / steps - 0.5))
    const [r, R] = [a, c].map(canopyRadius)
    b.quad(at(c, R, eave), at(a, r, eave), at(a, r, rotundaTop), at(c, R, rotundaTop), canopy)
    const center = at(angle, 0, rotundaTop)
    b.quad(center, at(c, R, rotundaTop), at(a, r, rotundaTop), at(a, r, rotundaTop), '#d4d2c9')
    b.quad(at(a, 6.2, eave), at(a, r, eave), at(c, R, eave), at(c, 6.2, eave), white)
  }
}
