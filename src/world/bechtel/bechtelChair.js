const walnut = '#5b3826'
const rust = '#b5562f'
const pi = Math.PI
const { sin, cos, tan } = Math

// Legs meet the armrests at this height. The side frames lean in toward it,
// and each pair of legs spreads front to back below it.
const joint = 0.596
const splay = 0.037
const front = { z: 0.295, pitch: -0.118 }
const rear = { z: -0.335, pitch: 0.092 }
const legZ = ({ z, pitch }, y) => z - (joint - y) * tan(pitch)

// The flat end of a rounded part spans this fraction of its half width.
const flat = 0.81

// Low walnut lounge chair, estimated from two photos of the suite commons.
// Same footprint, seated eye and yaw as a single-seat bench.
export function armchair(k, x, z, width, yaw) {
  const { box, rounded, solid } = k.fixture(x, z, yaw)
  const frameX = (y) => width / 2 - 0.046 + (joint - y) * tan(splay)
  solid(0, 0, width, 0.86)
  for (const s of [-1, 1]) {
    rounded(s * (width / 2 - 0.036), joint, -0.03, 0.064, 0.028, 0.78, walnut, 'wood')
    for (const leg of [front, rear]) sideLeg(rounded, s, leg, frameX)
    const y = 0.28, a = legZ(front, y), b = legZ(rear, y)
    box(s * frameX(y), y, (a + b) / 2, 0.024, 0.062, a - b, walnut, 'wood', 0, 0, s * splay)
  }
  // The cushion rests on two cross rails let into the side rails.
  for (const v of [0.29, -0.14]) box(0, 0.279, v, 2 * frameX(0.279), 0.042, 0.026, walnut, 'wood')
  rounded(0, 0.37, 0.082, width - 0.14, 0.14, 0.61, rust, 'upholstery')
  backrest(box, rounded, width, frameX)
  k.seats.push({ x, y: 1.23, z, yaw: pi - yaw })
}

function sideLeg(rounded, s, leg, frameX) {
  const w = 0.034, d = 0.046, { pitch } = leg
  // Lift the tilted end so its lowest corner just touches the floor.
  const foot = (flat / 2) * (w * cos(pitch) * sin(splay) + d * Math.abs(sin(pitch)))
  const y = (joint + foot) / 2
  const length = (joint - foot) / (cos(pitch) * cos(splay))
  rounded(s * frameX(y), y, legZ(leg, y), w, length, d, walnut, 'wood', 0, pitch, s * splay)
}

// Two rails share the rake of the back and touch its rear face. The lower
// one joins the rear legs, the upper one joins the armrests.
function backrest(box, rounded, width, frameX) {
  const y = 0.606, z = -0.325, thick = 0.11, lean = -0.2, rail = 0.024
  rounded(0, y, z, 0.7, 0.46, thick, rust, 'upholstery', 0, lean)
  const v = -(thick + rail) / 2
  for (const [u, half] of [[-0.15, frameX(0.446)], [-0.015, width / 2 - 0.036]])
    box(0, y + u * cos(lean) - v * sin(lean), z + u * sin(lean) + v * cos(lean),
      2 * half, 0.044, rail, walnut, 'wood', 0, lean)
}
