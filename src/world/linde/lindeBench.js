// The dark slatted bench below the Linde Laboratory stair (D144 1394.51 and
// the opposite view from Caltech Filming). Sizes are estimated. It faces west,
// (sin yaw, cos yaw) as in benchReach.js, so its back is at local -z.
const x = -153.86,
  z = 117.74,
  yaw = -Math.PI / 2
const iron = '#202324',
  timber = '#29241f'
const width = 1.67,
  depth = 0.54,
  seatHeight = 0.45,
  backHeight = 0.87,
  armHeight = 0.65,
  leg = 0.04,
  inset = 0.006,
  rail = 0.03,
  arm = { w: 0.05, h: 0.025 },
  plank = { d: 0.07, h: 0.022, count: 6 },
  slat = { d: 0.022, h: 0.055, pitch: 0.09, count: 4 },
  sink = 0.02

export function lindeBench(b, ground) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    base = ground(x, z),
    top = base + seatHeight,
    under = top - plank.h,
    backTop = base + backHeight,
    armUnder = base + armHeight - arm.h,
    rear = -depth / 2,
    front = depth / 2
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c]
  const box = (lx, lz, w, d, lo, hi, color) => {
    const [wx, wz] = at(lx, lz)
    b.box(wx, (lo + hi) / 2, wz, w, hi - lo, d, color, yaw)
  }

  // Iron end frames. Each leg finds its own grade on the sloping pavement.
  const end = width / 2 - arm.w / 2
  for (const lx of [-end, end]) {
    for (const [lz, hi] of [
      [front - inset - leg / 2, armUnder],
      [rear + inset + leg / 2, backTop],
    ]) {
      const corners = [-1, 1].flatMap((i) =>
        [-1, 1].map((j) => at(lx + (i * leg) / 2, lz + (j * leg) / 2)),
      )
      const foot = Math.min(...corners.map(([wx, wz]) => ground(wx, wz))) - sink
      box(lx, lz, leg, leg, foot, hi, iron)
    }
    box(lx, 0, rail, depth - (leg + inset) * 2, under - rail, under, iron)
    box(lx, 0, arm.w, depth, armUnder, armUnder + arm.h, iron)
  }

  const gap = (depth - plank.count * plank.d) / (plank.count - 1)
  for (let i = 0; i < plank.count; i++) {
    const lz = front - plank.d / 2 - i * (plank.d + gap)
    box(0, lz, width, plank.d, under, top, timber)
  }

  // Back slats on the front face of the rear legs.
  const slatZ = rear + inset + leg + slat.d / 2
  for (let i = 0; i < slat.count; i++) {
    const hi = backTop - i * slat.pitch
    box(0, slatZ, width, slat.d, hi - slat.h, hi, timber)
  }

  b.bench(x, z, top, width, depth, yaw)
  const back = inset + leg + slat.d
  b.contacts.box(...at(0, rear + back / 2), width, back, yaw, top, backTop)
}
