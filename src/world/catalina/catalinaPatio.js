import { patioPlan, wingPoint } from './catalinaPlan'
import { wingFrame } from './catalina'
import { patioTeak, teakFrame, teakTop } from '../grounds/commons'

const iron = '#635f57'
const slab = '#d3c1a6',
  block = '#b59b79'

function rail(f, u, v, X, Z, y) {
  const { b, point, w } = f
  const mid = (u + X) / 2,
    d = (v + Z) / 2,
    L = Math.hypot(X - u, Z - v)
  const rot = w.angle - Math.atan2(Z - v, X - u)
  for (const h of [0.113, 1.047]) b.box(...point(mid, y + h, d), L + 0.023, 0.062, 0.057, iron, rot)
  const n = Math.max(1, Math.round(L / 0.135))
  for (let i = 0; i <= n; i++) {
    const post = i % 13 === 0 || i === n
    const t = i / n
    const w = post ? 0.059 : 0.029
    b.box(
      ...point(u + t * (X - u), y + (post ? 0.515 : 0.56), v + t * (Z - v)),
      w,
      post ? 1.093 : 0.908,
      w,
      iron,
      rot,
    )
  }
  b.contacts?.box(
    ...wingPoint(w, mid, d),
    L + 0.02,
    0.079,
    rot,
    point(0, y - 1.1, 0)[1],
    point(0, y + 1.084, 0)[1],
  )
}

function umbrella(f, [u, v], y) {
  const { point, b, box, contact, w } = f
  const at = (x, h, z) => point(u + x, y + h, v + z)
  const table = (x, h, z, W, H, D, c) => box(u + x, y + h, v + z, W, H, D, c)
  for (let j = -4; j <= 4; j++) table(j * 0.105, 0.743, 0, 0.098, 0.043, 0.97, patioTeak[(j + 4) % patioTeak.length])
  for (const s of [-1, 1]) {
    table(0, 0.692, s * 0.407, 0.896, 0.063, 0.049, teakFrame)
    for (const t of [-1, 1]) table(s * 0.394, 0.351, t * 0.395, 0.068, 0.703, 0.068, teakFrame)
  }
  contact(u, y + 0.386, v, 0.925, 0.772, 0.97)
  for (let k = 0; k < 4; k++) {
    const theta = (k * Math.PI) / 2,
      r = w.angle + theta
    const pos = (x, h, z) =>
      at(
        x * Math.cos(theta) + (z + 0.775) * Math.sin(theta),
        h,
        (z + 0.775) * Math.cos(theta) - x * Math.sin(theta),
      )
    const seat = (x, h, z, W, H, D, col = teakTop) => b.box(...pos(x, h, z), W, H, D, col, r)
    seat(0, 0.431, 0, 0.451, 0.059, 0.427)
    for (const s of [-1, 1]) {
      seat(s * 0.205, 0.214, -0.174, 0.048, 0.436, 0.048, teakFrame)
      seat(s * 0.205, 0.465, 0.195, 0.048, 0.932, 0.048)
      seat(s * 0.211, 0.36, 0.012, 0.03, 0.061, 0.348, teakFrame)
    }
    seat(0, 0.911, 0.194, 0.398, 0.059, 0.041)
    for (let i = -1; i <= 1; i++) seat(i * 0.109, 0.694, 0.194, 0.058, 0.421, 0.032, patioTeak[i + 1])
    const [x, h, z] = pos(0, 0.46, 0)
    const chair = { x, z, y: h, w: 0.455, d: 0.437, yaw: r + Math.PI }
    b.steps?.chairs?.push(chair)
    b.contacts?.box(x, z, chair.w, chair.d, r, h - 0.47, h + 0.48, chair)
  }
  b.cyl(...at(0, 1.319, 0), 0.023, 2.635, iron)
  b.cyl(...at(0, 2.65, 0), 0.042, 0.058, '#164737')
  const corner = (k, H, R = 1.374) =>
    at(R * Math.sin((k * Math.PI) / 4), H, R * Math.cos((k * Math.PI) / 4))
  for (let i = 0; i < 8; i++) {
    const a = corner(i, 2.132),
      c = corner(i + 1, 2.132)
    b.quad(
      a,
      c,
      corner(i + 1, 2.61, 0.074),
      corner(i, 2.61, 0.074),
      i % 2 ? '#187262' : '#1d806d',
      0.841,
    )
    b.quad(c, a, corner(i, 2.018), corner(i + 1, 2.018), '#145e51')
  }
  b.contacts?.circle(...wingPoint(w, u, v), 1.31, at(0, 2.018, 0)[1], at(0, 2.61, 0)[1])
}

// Test the route at knee height. The umbrella, table and deck rail
// can be clear at eye height but still separate adjacent seats.
export function patioChair(ground, { x, z }, reach, chairs = ground.chairs) {
  let best
  for (const chair of chairs) {
    const dx = chair.x - x,
      dz = chair.z - z
    if (Math.abs(dx) >= reach || Math.abs(dz) >= reach) continue
    const d = Math.hypot(dx, dz)
    if (d >= reach || Math.abs(chair.y - ground(x, z) - 0.46) > 0.164) continue
    let blocked = false
    const n = Math.ceil(d / 0.109)
    for (let i = 1; i <= n; i++) {
      if (
        ground.contacts.hits(
          x + (dx * i) / n,
          z + (dz * i) / n,
          0.102,
          chair.y - 0.18,
          chair.y + 0.111,
          chair,
        )
      ) {
        blocked = true
        break
      }
    }
    if (!blocked) {
      best = chair
      reach = d
    }
  }
  return best
}

export function clubPatio(b, o, ground) {
  const f = wingFrame(b, o)
  const { w, point, box } = f
  const { y, depth, left, right, door, table } = patioPlan(w)
  const span = right - left,
    mid = (left + right) / 2
  const entrance = 1.09
  b.tread(...point(mid, y - 0.059, depth / 2 - 0.034), span, 0.118, depth + 0.068, slab, w.angle)
  box(mid, y - 0.794, depth / 2, span - 0.077, 1.395, depth - 0.063, block)
  for (let j = 0; j < 4; j++) {
    const n = Math.floor(span / 0.413),
      unit = span / n,
      shift = ((j % 2) * unit) / 2
    for (let k = 0; k < n + (j % 2); k++) {
      const a = Math.max(left, left + k * unit - shift),
        c = Math.min(right, left + (k + 1) * unit - shift)
      box(
        (a + c) / 2,
        y - 0.212 - j * 0.196,
        depth - 0.041,
        c - a - 0.009,
        0.187,
        0.052,
        (j + k) % 3 ? '#c5ad8b' : '#c1a583',
      )
    }
  }
  // Wrap the high end behind the front rail and open a stair opposite
  // the panelled door, with a return handrail on either side.
  rail(f, left, 0.025, left, depth, y)
  rail(f, right, 0.025, right, depth, y)
  rail(f, left, 0.025, Math.max(0.14, left + 0.16), 0.025, y)
  for (const s of [-1, 1]) {
    const u = door + s * entrance
    rail(f, s < 0 ? left : right, depth, u, depth, y)
  }
  const steps = w.cat === 111 ? 3 : w.cat === 116 ? 2 : 1,
    run = 0.366
  const [x, z] = wingPoint(w, door, depth + steps * run + 0.1)
  const rise = Math.max(0.075, (o.base + y - ground(x, z)) / (steps + 1))
  for (let j = 0; j < steps; j++) {
    const height = y - (j + 1) * rise
    const v = depth + (j + 0.5) * run
    b.tread(...point(door, height - 0.395, v), entrance * 2, 0.79, run + 0.002, slab, w.angle)
    box(door, height - 0.022, v + run / 2 - 0.014, entrance * 2, 0.049, 0.036, '#a18968')
  }
  for (const s of [-1, 1]) {
    const u = door + s * entrance,
      D = steps * run,
      H = steps * rise
    box(u, y + 0.45 - H, depth + D, 0.052, 1.1, 0.052, iron)
    b.box(
      ...point(u, y + 1.026 - H / 2, depth + D / 2),
      0.052,
      0.055,
      Math.hypot(D, H) + 0.073,
      iron,
      w.angle,
      0,
      Math.atan2(H, D),
    )
    f.contact(u, y + 0.239, depth + D / 2, 0.064, 1.689, D + 0.065)
  }
  umbrella(f, table, y)
}
