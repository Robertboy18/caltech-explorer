import { hedge } from '../grounds/walkDetails'

// Shaded court west of West Bridge, from the 2023 film and B23. A rust
// parasol over a slatted table with four chairs, a timber armchair bench and
// a carved limestone bench. Campus metres. Small dimensions are estimates.
const table = { x: -120.35, z: 151.98, radius: 0.52, top: 0.745 }
// The canopy heights are surveyed elevations, independent of the grade.
const canopy = { radius: 1.39, eave: 1.92, apex: 2.49, sides: 8 }
const chair = { reach: 0.82, seat: 0.455, width: 0.44, depth: 0.44 }
const timberBench = { x: -123.24, z: 146.4, width: 2.1, depth: 0.59, seat: 0.47 }
const stoneBench = { x: -118.15, z: 152.1, width: 2.96, depth: 0.52, seat: 0.46 }
const west = -Math.PI / 2,
  sink = 0.03

const cloth = ['#903d27', '#893a26'],
  rib = '#33261f',
  boards = ['#80573a', '#8b6040', '#765036'],
  boardFrame = '#664329',
  rich = ['#5a3322', '#633a27'],
  richFrame = '#4d2b1d',
  oak = ['#87603f', '#7d5839'],
  oakFrame = '#69482f',
  stone = '#d8cfbb',
  stoneShade = '#c6bba4',
  carving = '#a99d86'

// Seats face local +v. Heights are above the grade at the centre.
function place(b, ground, x, z, yaw) {
  const y = ground(x, z),
    c = Math.cos(yaw),
    s = Math.sin(yaw)
  const at = (u, v) => [x + u * c + v * s, z - u * s + v * c]
  function box(u, h, v, w, H, d, color, pitch = 0) {
    const [px, pz] = at(u, v)
    b.box(px, y + h, pz, w, H, d, color, yaw, 0, pitch)
  }
  // Reach the lowest corner of the foot, so no edge floats on a slope.
  function leg(u, v, w, d, top, color) {
    const levels = [-1, 1].flatMap((i) =>
      [-1, 1].map((j) => ground(...at(u + (i * w) / 2, v + (j * d) / 2))),
    )
    const foot = Math.min(...levels) - sink - y
    box(u, (foot + top) / 2, v, w, top - foot, d, color)
  }
  function block(u, v, w, d, low, high) {
    b.contacts?.box(...at(u, v), w, d, yaw, y + low, y + high)
  }
  return { y, at, box, leg, block }
}

function slatTable(b, ground) {
  const { x, z, radius, top } = table,
    { y, box, leg } = place(b, ground, x, z, 0)
  for (let i = -4; i <= 4; i++) {
    const u = i * 0.115
    box(u, top - 0.0175, 0, 0.103, 0.035, 2 * Math.sqrt(radius ** 2 - u ** 2), boards[(i + 4) % 3])
  }
  // The legs stand on the diagonals, clear of everyone's knees.
  for (const v of [-0.26, 0.26]) {
    box(0, top - 0.055, v, 0.84, 0.04, 0.05, boardFrame)
    for (const u of [-0.26, 0.26]) leg(u, v, 0.045, 0.045, top - 0.05, boardFrame)
  }
  // Block only the top. A full-height drum would crowd the seated knees.
  b.contacts?.circle(x, z, radius, y + top - 0.075, y + top)
}

function parasol(b, ground) {
  const { x, z } = table,
    { radius, eave, apex, sides } = canopy,
    y = ground(x, z),
    foot = y - 0.05,
    rise = apex - eave,
    turn = (2 * Math.PI) / sides
  const rim = (k) => {
    const a = (k + 0.5) * turn
    return [x + radius * Math.sin(a), eave, z + radius * Math.cos(a)]
  }
  for (let k = 0; k < sides; k++) {
    const tip = [x, apex, z],
      a = (k + 0.5) * turn
    b.quad(rim(k), rim(k + 1), tip, tip, cloth[k % 2])
    // Slim ribs follow the seams just below the cloth.
    b.box(
      x + (radius / 2) * Math.sin(a),
      (eave + apex) / 2 - 0.014,
      z + (radius / 2) * Math.cos(a),
      0.018,
      0.018,
      Math.hypot(radius, rise) - 0.02,
      rib,
      a,
      0,
      Math.atan2(rise, radius),
    )
  }
  b.cyl(x, (foot + apex) / 2, z, 0.024, apex - foot, rib)
  b.cyl(x, y + 0.01, z, 0.2, 0.09, rib)
  b.cyl(x, apex - 0.09, z, 0.045, 0.06, rib)
  b.cyl(x, apex + 0.03, z, 0.022, 0.1, rib)
  b.contacts?.circle(x, z, 0.03, foot, apex)
  // A low camera can look under the shade. Above the eave follow
  // the tapering cloth with three progressively smaller contact discs.
  for (let i = 0; i < 3; i++)
    b.contacts?.circle(
      x,
      z,
      (radius * (3 - i)) / 3,
      eave + (rise * i) / 3 - 0.02,
      eave + (rise * (i + 1)) / 3,
    )
}

function slatChair(b, ground, x, z, yaw) {
  const { seat, width, depth } = chair,
    { y, box, leg, block } = place(b, ground, x, z, yaw)
  const back = -0.236,
    side = width / 2 - 0.02
  for (let k = 0; k < 4; k++)
    box(0, seat - 0.0125, (k - 1.5) * 0.11, width, 0.025, 0.1, rich[k % 2])
  for (const s of [-1, 1]) {
    box(s * side, seat - 0.05, -0.015, 0.03, 0.05, 0.43, richFrame)
    leg(s * side, 0.185, 0.036, 0.036, seat - 0.03, richFrame)
    leg(s * side, back, 0.036, 0.036, seat + 0.6, richFrame)
  }
  box(0, seat + 0.14, back, 0.39, 0.04, 0.022, richFrame)
  box(0, seat + 0.565, back, 0.39, 0.065, 0.022, richFrame)
  for (let k = 0; k < 4; k++)
    box((k - 1.5) * 0.085, seat + 0.35, back, 0.05, 0.4, 0.016, rich[k % 2])
  block(0, back, width, 0.045, seat, seat + 0.6)
  b.bench(x, z, y + seat, width, depth, yaw, true)
}

function armBench(b, ground) {
  const { x, z, width, depth, seat } = timberBench,
    { y, box, leg, block } = place(b, ground, x, z, west)
  const lean = 0.12,
    arm = 0.1,
    end = (width - arm) / 2,
    clear = width - 2 * arm
  const backV = (h) => -0.2 - h * Math.tan(lean)
  for (const s of [-1, 0, 1]) {
    leg(s * end, 0.235, 0.07, 0.07, s ? seat + 0.21 : seat - 0.04, oakFrame)
    leg(s * end, -0.2, 0.07, 0.07, s ? seat : seat - 0.04, oakFrame)
    box(s * 0.95, seat - 0.07, 0.02, 0.06, 0.07, 0.51, oakFrame)
    if (!s) continue
    box(s * end, seat + 0.27, backV(0.27), 0.07, 0.58, 0.045, oakFrame, -lean)
    box(s * end, seat + 0.22, 0.03, arm, 0.04, 0.51, oak[0])
    block(s * end, 0, arm, depth, -0.18, seat + 0.24)
  }
  for (let k = 0; k < 5; k++)
    box(0, seat - 0.0175, 0.245 - k * 0.093, 1.96, 0.035, 0.08, oak[k % 2])
  for (let k = 0; k < 4; k++) {
    const h = 0.13 + k * 0.125
    box(0, seat + h, backV(h) + 0.03, 1.98, 0.09, 0.025, oak[k % 2], -lean)
  }
  block(0, -0.25, width, 0.09, seat, seat + 0.55)
  // Register the clear seat, so nobody sits through an arm.
  b.bench(x, z, y + seat, clear, depth, west)
}

function limestoneBench(b, ground) {
  const { x, z, width, depth, seat } = stoneBench,
    { y, at, box, leg } = place(b, ground, x, z, west)
  const r = depth / 2,
    straight = width - depth
  // A thick top with half-round ends over a narrower moulding.
  for (const [inset, h, H, color] of [
    [0, seat - 0.04, 0.08, stone],
    [0.035, seat - 0.105, 0.05, stoneShade],
  ]) {
    box(0, h, 0, straight, H, depth - 2 * inset, color)
    for (const s of [-1, 1]) {
      const [px, pz] = at((s * straight) / 2, 0)
      b.cyl(px, y + h, pz, r - inset, H, color)
    }
  }
  for (const s of [-1, 1]) {
    const u = s * 0.95
    leg(u, 0, 0.44, 0.44, 0.12, stoneShade)
    box(u, 0.215, 0, 0.32, 0.21, 0.35, stone)
    box(u, 0.315, 0, 0.39, 0.04, 0.41, stoneShade)
    // Shallow carved flutes show on the front and rear of each pedestal.
    for (const i of [-1, 0, 1]) box(u + i * 0.085, 0.21, 0, 0.022, 0.14, 0.356, carving)
  }
  b.bench(x, z, y + seat, width, depth, west)
}

export function bridgeShade(b, ground) {
  slatTable(b, ground)
  parasol(b, ground)
  // Every chair on a cardinal side looks at the table.
  for (const [u, v, yaw] of [
    [0, 1, Math.PI],
    [1, 0, west],
    [0, -1, 0],
    [-1, 0, -west],
  ])
    slatChair(b, ground, table.x + u * chair.reach, table.z + v * chair.reach, yaw)
  armBench(b, ground)
  limestoneBench(b, ground)
}

// North side of the descent has small spikes in exposed soil. The south
// side has a trimmed screen running parallel with the service road.
// Keep the transverse approach open between the hedge and upper step.
export function bridgeBank(b, g) {
  const x = -112.69
  hedge(b, g, x, 151, 0, 12.74, 1.22)
  // Include the last clump at 163.74 and its projecting leaves.
  for (let i = 0; i <= 13; i++) {
    const z = Math.min(150.96 + i, 163.74),
      y = g(x, z)
    b.contacts?.box(x, z, 0.93, 1.01, 0, y - 0.27, y + 1.22)
    const low = g(-112.12, z)
    b.box(-112.12, low - 0.043, z, 0.145, 0.44, 0.998, '#a73a2d')
  }
  b.fine(() => {
    for (const x of [-115.39, -114.25, -113.18])
      for (const z of [142.52, 143.51, 144.52]) {
        const y = g(x, z) - 0.03
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4 + z,
            dx = Math.cos(a),
            dz = Math.sin(a)
          const reach = 0.09 + 0.019 * i
          const color = ['#6a814c', '#576f43', '#38543b'][i % 3]
          const h = 0.54 - 0.016 * i + 0.057 * Math.sin(4 * x + i)
          const side = (s) => [
            x + dx * 0.12 + s * dz * 0.052,
            y + h * 0.55,
            z + dz * 0.12 - s * dx * 0.052,
          ]
          b.quad([x, y, z], side(-1), [x + dx * reach, y + h, z + dz * reach], side(1), color)
        }
      }
  })
}
