import { ExtrudeGeometry, Shape } from 'three'

// Caltech Filming Treehouse views 1 and 2. The two storeys follow the
// exterior at 3.85 m. The opening and tread count are visual estimates.
// This is a display stair, with no new walkable floor above the lounge.
const x = 3.02, z = -.02, turn = .304
const white = '#f3f2e9', wood = '#d49c5a'
const level = 3.85, count = 23, rise = level / count

function wedge(depth, arc, outer) {
  const outline = new Shape()
  const slope = Math.tan(arc / 2)
  outline.moveTo(-.081 * slope, -.081)
  for (const [r, s] of [[outer, -1], [outer, 1], [.081, 1]])
    outline.lineTo(s * slope * r, -r)
  return new ExtrudeGeometry(outline, { depth, bevelEnabled: false }).rotateX(-Math.PI / 2)
}

function stairwell(k) {
  const { box, w, d, h } = k
  const start = 1.74, end = w - .09, half = 1.44, top = 5.87
  const center = (start + end) / 2, width = end - start
  // The timber soffit turns up around the stair. Close the view high
  // above the landing rather than depicting an unsurveyed second room.
  box((start - w) / 2, h + .125, 0, w + start, .25, 2 * d, white)
  box(w - .045, h + .125, 0, .09, .25, 2 * d, white)
  for (const s of [-1, 1]) {
    box(center, h + .125, s * (d + half) / 2, width, .25, d - half, white)
    box(center, (top + level) / 2, s * (half + .045), width, top - level, .09, white)
    box(s < 0 ? start - .04 : end + .04, (top + level) / 2, 0, .08, top - level, 2 * half, white)
  }
  box(center, top + .052, 0, width, .104, 2 * half, '#fff9e9')
  box(center, top - .021, 0, 1.52, .041, .42, '#fffcea', 'light')
  for (const s of [-1, 1]) {
    const u = s < 0 ? start : end
    box(u, level / 2 + h / 2, 0, .026, level - h, 2 * half, '#c6a17a', 'wood')
  }
}

export function spiral(k) {
  stairwell(k)
  k.solid(x, z, 2.56, 2.56, false)
  k.contact(x, z, 2.24, 2.24, .19)
  k.drum(x, 2.4, z, .196, 4.8, .196, white, 'metal')
  const shell = k.profile('tread', 'matte', wedge(.088, turn - .002, 1.245))
  const cap = k.profile('nosing', 'wood', wedge(.031, turn - .007, 1.228))
  const railRadius = 1.20
  for (let i = 0; i < count; i++) {
    const a = -.85 + i * turn
    const y = (i + 1) * rise
    shell(x, y - .119, z, white, a)
    cap(x, y - .031, z, wood, a)
    const part = k.fixture(x, z, a)
    part.box(0, y - .051, 1.242, .379, .136, .032, white)
    // The handrail follows the chord. The outer posts reach its slope,
    // including the last few treads above the main ceiling.
    const chord = 2 * railRadius * Math.tan(turn / 2)
    for (const t of [-1 / 3, 0, 1 / 3]) {
      const height = .936 + t * rise
      part.drum(t * chord, y + height / 2, railRadius, .024, height + .018, .024, white, 'metal')
    }
    part.box(0, y + .936, railRadius, Math.hypot(chord, rise) + .006, .05, .059,
      wood, 'wood', 0, 0, Math.atan2(rise, chord))
  }
  // Follow the final tread around the outer rail and meet the landing
  // along its leading radial edge, without two coplanar walking surfaces.
  const angle = -.85 + (count - 1) * turn
  const slab = new Shape()
  slab.moveTo(2.29, -1.44)
  const slope = Math.tan((turn - .007) / 2)
  for (const [r, u] of [[1.25, -.19], [1.25, 1.25 * slope], [.08, .08 * slope]])
    slab.lineTo(x + r * Math.sin(angle) + u * Math.cos(angle), -z - r * Math.cos(angle) + u * Math.sin(angle))
  slab.lineTo(3.6, -.092)
  slab.lineTo(3.6, -1.44)
  const shape = new ExtrudeGeometry(slab, { depth: .114, bevelEnabled: false }).rotateX(-Math.PI / 2)
  k.profile('landing', 'wood', shape)(0, level - .114, 0, wood)
}
