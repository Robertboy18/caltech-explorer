// Dark steel signal mast shared by the Hill Ave (C36) and Athletics (D39)
// corners. Diameters and the arm profile are estimated from the film.
const steel = '#433936',
  iron = '#332f2c',
  glow = '#fff8cf'
const pole = 0.0775,
  pedestal = 0.1175,
  plinth = 0.53,
  buried = 0.1
const thick = 0.135,
  pieces = 3
// Whole quarter turns leave no rounding error off the axis.
const snap = (v) => (Math.abs(v) < 1e-9 ? 0 : v)
function heading(x, z, a) {
  const u = snap(Math.sin(a)),
    v = snap(Math.cos(a))
  return (d) => [x + d * u, z + d * v]
}
// Every box on the mast, by distance d along the yaw and height h above the
// base. Both the drawing and the contacts read this list.
function fittings(height, lamp, arm) {
  const list = []
  const add = (d, h, w, tall, long, color, pitch = 0) =>
    list.push({ d, h, w, tall, long, color, pitch })
  if (lamp > 0) {
    const h = height - 0.21,
      shaft = lamp - 0.35
    add(shaft / 2, h, 0.07, 0.07, shaft, steel)
    add(lamp, h, 0.46, 0.22, 0.74, steel)
    // The lens sits a centimetre proud of the underside.
    add(lamp, h - 0.11, 0.38, 0.02, 0.66, glow)
  }
  if (arm) {
    const { reach, root = 5.16, tip = 6.56 } = arm
    // The inner third takes most of the rise to keep the arm above traffic.
    const levels = [root, root + 0.6 * (tip - root), root + 0.9 * (tip - root), tip]
    for (let i = 0; i < pieces; i++) {
      const t = (i + 1) / pieces,
        run = reach / pieces,
        climb = levels[i + 1] - levels[i],
        pitch = Math.atan2(climb, run)
      // Lap back into the previous piece to close the wedge at each bend.
      const long = Math.hypot(run, climb) + (i ? 0.03 : 0)
      add(
        reach * t - (long / 2) * Math.cos(pitch),
        levels[i + 1] - (long / 2) * Math.sin(pitch),
        thick,
        thick,
        long,
        steel,
        pitch,
      )
    }
    add(reach, tip, 0.19, 0.19, 0.16, iron)
  }
  return list
}
function solids(x, y, z, height, a, list, box, circle) {
  const at = heading(x, z, a)
  circle(x, z, pedestal, y - buried, y + plinth)
  circle(x, z, pole, y + plinth, y + height)
  for (const { d, h, w, tall, long, pitch } of list) {
    const s = Math.abs(Math.sin(pitch)),
      c = Math.cos(pitch),
      half = (tall * c + long * s) / 2
    box(...at(d), w, long * c + tall * s, a, y + h - half, y + h + half)
  }
}
// box(x,z,w,d,ry,bottom,top) and circle(x,z,r,bottom,top), as in contacts.
export function mastSolids(x, y, z, height, a, lamp, arm, box, circle) {
  solids(x, y, z, height, a, fittings(height, lamp, arm), box, circle)
}
// y is the ground. The lamp and arm extend along a: S=0, E=PI/2, N=PI, W=-PI/2.
// An arm needs a mast taller than its root.
export function signalMast(b, x, y, z, height, a = 0, lamp = 0, arm) {
  const list = fittings(height, lamp, arm),
    at = heading(x, z, a)
  b.cyl(x, y + (plinth - buried) / 2, z, pedestal, plinth + buried, iron)
  b.cyl(x, y + (height - buried) / 2, z, pole, height + buried, steel)
  for (const { d, h, w, tall, long, color, pitch } of list) {
    const [X, Z] = at(d)
    const beam = b.beam ?? b.box
    beam.call(b, X, y + h, Z, w, tall, long, color, a, 0, -pitch)
  }
  if (b.contacts)
    solids(
      x,
      y,
      z,
      height,
      a,
      list,
      (...p) => b.contacts.box?.(...p),
      (...p) => b.contacts.circle?.(...p),
    )
}
