import { CylinderGeometry, ExtrudeGeometry, Shape, ShapeGeometry } from 'three'

const white = '#f6f1e6',
  trim = '#e8dfce',
  iron = '#363636',
  metal = '#b3b6b5',
  glass = '#243440'
const sides = [-1, 1]

// Approximate plan from the 82–84 s film and the Facilities still. The
// survey supports a balcony near y=5.95. Levels use campus coordinates.
const balcony = { u: 8.35, half: 1.55, out: 1.61, top: 5.95, head: 8.9 }
const door = { u: 11.51, sill: -0.07 }
// Estimated from the same views.
const canopy = { soffit: 4.36, rise: 0.4, out: 1.6, drop: 0.9, reach: 1.7 }

// Equilateral pointed arch standing on y=0.
function pointed(half, spring) {
  const s = new Shape()
  s.moveTo(-half, 0)
  s.lineTo(half, 0)
  s.lineTo(half, spring)
  s.absarc(-half, spring, half * 2, 0, Math.PI / 3, false)
  s.absarc(half, spring, half * 2, (Math.PI * 2) / 3, Math.PI, false)
  return new ShapeGeometry(s, 6)
}

// Unit springing: solid in the top corner, hollowed by a quarter circle.
function springing() {
  const s = new Shape()
  s.moveTo(0, 0)
  s.lineTo(0, -1)
  s.absarc(1, -1, 1, Math.PI, Math.PI / 2, true)
  return new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 7 })
}

function upperBand(box, h, L) {
  const pitch = L / 10
  for (let j = 1; j < 10; j++) {
    box(j * pitch, h - 1.56, 0.17, 3, 0.16, 0.35, white)
    if (j === 9) continue
    const u = (j + 0.5) * pitch
    box(u, h - 2.03, pitch - 0.17, 2.11, 0.06, 0.1, iron)
    box(u, h - 2.03, pitch - 0.31, 1.97, 0.12, 0.06, glass)
    box(u, h - 2.03, 0.06, 1.97, 0.163, 0.04, metal)
  }
}

function roundBalcony(b, box, pos, yaw, base) {
  const { u, half, out } = balcony,
    deck = balcony.top - base,
    H = balcony.head - balcony.top
  const slab = new CylinderGeometry(1, 1, 1, 10, 1, false, -Math.PI / 2, Math.PI)
  b.shape(slab, ...pos(u, deck - 0.14, 0), half, 0.28, out, trim, yaw)
  box(u, deck + H / 2, 1.8, H, 0.06, 0.1, iron)
  for (const s of sides) box(u + s * 0.43, deck + H / 2, 0.76, H - 0.16, 0.12, 0.06, glass)
  const edge = (j) => {
    const t = (j / 20 - 0.5) * Math.PI
    return [u + (half - 0.07) * Math.sin(t), (out - 0.07) * Math.cos(t)]
  }
  for (let j = 1; j < 20; j++) {
    const [a, d] = edge(j)
    box(a, deck + 0.51, 0.024, 1.02, d, 0.024, iron)
  }
  for (let j = 0; j < 20; j += 2) {
    const [a, d] = edge(j),
      [A, D] = edge(j + 2)
    const turn = yaw + Math.atan2(d - D, A - a),
      w = Math.hypot(A - a, D - d) + 0.02
    for (const v of [0.1, 1.03])
      b.box(...pos((a + A) / 2, deck + v, (d + D) / 2), w, 0.045, 0.045, iron, turn)
  }
}

function entrance(b, box, pos, yaw, base, L) {
  const { soffit, rise, out, drop, reach } = canopy,
    sill = door.sill - base,
    v = soffit - base
  b.shape(pointed(0.88, 1.4), ...pos(door.u, sill, 0.04), 1, 1, 1, '#281b17', yaw)
  b.shape(pointed(0.75, 1.4), ...pos(door.u, sill, 0.075), 1, 1, 1, '#4b3022', yaw)
  box(door.u, sill + 1.3, 0.025, 2.6, 0.084, 0.02, '#281b17')
  for (const side of sides) {
    const u = door.u + side * 0.19
    box(u, sill + 1.6, 0.13, 0.84, 0.084, 0.016, '#271911')
    box(u, sill + 1.6, 0.09, 0.8, 0.095, 0.012, glass)
    box(u, sill + 1.01, 0.026, 0.25, 0.142, 0.034, '#b69c73')
    for (const h of [0.9, 1.12]) box(u, sill + h, 0.025, 0.026, 0.11, 0.078, iron)
  }
  box(L / 2, v + rise / 2, L, rise, out / 2, out, trim)
  const curve = springing()
  b.shape(curve, ...pos(0, v, 0), reach, drop, out, trim, yaw)
  // Turned about, the same solid runs back from the canopy edge to the wall.
  b.shape(curve, ...pos(L, v, out), reach, drop, out, trim, yaw + Math.PI)
}

// South Mudd's west end: blank stucco, one balcony and a sheltered side door.
export function muddWest(b, o, L, plane, box, pos) {
  const { h, base } = o
  const [x, , z] = pos(0, 0, 0),
    [X, , Z] = pos(1, 0, 0)
  const yaw = Math.atan2(z - Z, X - x)
  plane(0, -4, L, h + 4, 0, white)
  box(L / 2, h, L + 2.54, 0.34, 0.5, 1.87, trim)
  upperBand(box, h, L)
  roundBalcony(b, box, pos, yaw, base)
  entrance(b, box, pos, yaw, base, L)
  return true
}
