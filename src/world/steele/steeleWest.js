// Steele's west front, from eEnDLCdxopk at 16:16–16:22 and B23.
// u runs south along the wall, d is measured outward from the white facade.
const glass = '#243440',
  frame = '#59666d',
  silver = '#b3b6b5',
  pale = '#ebe6da',
  trim = '#e1d9c8'
const joint = '#b9b1a1',
  dark = '#2b2d2e'
const sides = [-1, 1]

// Door, canopy and threshold heights are absolute; the strips are local.
const sillY = 0.94,
  soffitY = 3.84,
  canopyY = 4.2
const strip = { count: 14, width: 1.1, foot: 0.23, head: 12.78 }
const canopy = { u: 9.94, width: 8.76, depth: 3.25 }
const entry = { u: 10, width: 4.6, doorHeight: 2.24 }
const cheek = { u: 6.99, width: 1.31, face: 0.16 }

export function steeleWest(base, L, plane, box) {
  const sill = sillY - base,
    soffit = soffitY - base,
    top = canopyY - base
  strips(L, top, box)
  entrance(sill, soffit, box)
  hood(soffit, top, box)
  // Blank pier face; the lettering is placed separately.
  box(
    cheek.u,
    (soffit + 0.01) / 2,
    cheek.width,
    soffit + 0.01,
    (cheek.face - 0.02) / 2,
    cheek.face + 0.02,
    pale,
  )
}

function strips(L, top, box) {
  for (let j = 0; j < strip.count; j++) {
    const u = ((j + 0.5) * L) / strip.count
    const foot = j === 2 || j === 3 ? top + 0.06 : strip.foot
    const v = (foot + strip.head) / 2,
      H = strip.head - foot
    box(u, v, strip.width, H, 0.04, 0.1, frame)
    box(u, v, strip.width - 0.1, H - 0.1, 0.07, 0.07, glass)
    box(u, v, 0.05, H - 0.1, 0.115, 0.03, silver)
  }
}

function entrance(sill, soffit, box) {
  const { u, width, doorHeight } = entry
  const middle = (sill + soffit) / 2,
    height = soffit - sill
  box(u, middle, width, height, 0.04, 0.08, glass)
  // Door jambs, sidelight bars and field edges carry through the transom.
  for (const s of sides)
    for (const a of [1.02, 1.66, 2.27]) box(u + s * a, middle, 0.06, height, 0.08, 0.06, silver)
  box(u, sill + doorHeight + 0.03, width, 0.06, 0.08, 0.07, silver)
  box(u, sill - 0.04, width, 0.08, 0.0775, 0.175, trim)
  for (const s of sides) {
    box(u + s * 0.49, sill + doorHeight / 2, 0.96, doorHeight, 0.1, 0.05, silver)
    box(u + s * 0.49, sill + 1.17, 0.74, 1.9, 0.128, 0.012, glass)
    box(u + s * 0.07, sill + 1.1, 0.035, 0.45, 0.145, 0.045, dark)
  }
}

function hood(soffit, top, box) {
  const { u, width, depth } = canopy
  const inner = width - 0.02,
    face = depth - 0.012,
    body = top - 0.012 - soffit
  box(u, soffit + body / 2, inner, body, (face - 0.02) / 2, face + 0.02, pale)
  box(u, top - 0.015, width, 0.03, (depth - 0.02) / 2, depth + 0.02, trim)
  // Two shallow reveals wrap the front and both ends of the fascia.
  for (const h of [0.1, 0.21]) {
    box(u, soffit + h, inner, 0.012, depth - 0.006, 0.012, joint)
    // End just behind the slab front, so their shared corner cannot flicker.
    for (const s of sides)
      box(
        u + s * (width / 2 - 0.006),
        soffit + h,
        0.012,
        0.012,
        (face - 0.006) / 2,
        face - 0.006,
        joint,
      )
  }
  for (const a of [-2.6, 0, 2.6])
    for (const d of [1.05, 2.2]) box(u + a, soffit - 0.006, 0.18, 0.016, d, 0.18, dark)
}

// Distinct sign beside the shaded opening along the southern pass.
// The film confirms the recess but does not resolve the door leaves.
export function steeleReturn(edge, base, L, box) {
  if (edge === 0) {
    box(4.58, 2.55 - base, 2.1, 1.16, 0.05, 0.104, pale)
    return
  }
  const u = L / 2
  box(u, 2.37 - base, 2.78, 3.11, 0.024, 0.059, dark)
  box(u, 2.45 - base, 2.49, 2.97, 0.066, 0.04, glass)
  box(u, 3.954 - base, 2.78, 0.094, 0.059, 0.076, dark)
}
