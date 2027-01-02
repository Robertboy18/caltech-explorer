// Local only. Exercise the real room handler against the complete rendered
// campus, including the path alignment pass, planted trees and furnishings.
import { enter, handle, lobby } from '../rooms/state.js'
import { staticBlock, ground as elevation } from '../rooms/playfield.js'
import { benchInReach } from '../src/gameplay/benchReach.js'
import { lindeBenches } from '../src/world/linde/lindeBenches.js'
import { patioChair } from '../src/world/catalina/catalinaPatio.js'

const now = 120000,
  reach = 1.65
const cm = (x) => Math.round(x * 100) / 100

function samples() {
  const targets = new Map()
  const add = (x, z, yaw, mode) => {
    const t = [cm(x), cm(z), cm(yaw), mode]
    targets.set(t.join('/'), t)
  }
  return { add, targets }
}

export function railTargets(flights) {
  const { add, targets } = samples()
  for (const { x, z, dx, dz, length, width, centerRail } of flights) {
    const n = Math.ceil(length * 4)
    const edge = width / 2 - 0.065
    for (const rail of centerRail ? [-edge, 0, edge] : [-edge, edge])
      for (let j = 0; j <= n; j++)
        for (const offset of [-0.18, 0, 0.18]) {
          const px = x + ((j * length) / n) * dx - dz * (rail + offset)
          const pz = z + ((j * length) / n) * dz + dx * (rail + offset)
          add(px, pz, 0, 1)
          for (let r = -3; r <= 4; r++) {
            const a = (r * Math.PI) / 4
            add(px + 1.6 * Math.sin(a), pz - 1.6 * Math.cos(a), a, 0)
          }
        }
  }
  return targets.values()
}

// Cover the seat, its edges and a margin around it. Walkers stand where the
// first landing tried behind them falls on the furniture.
// The two L returns and central pot block the approach but can't be
// claimed as seats. Read their contact shapes from the same builder.
export function gardenSurround() {
  const list = []
  const box = (x, z, w, d, yaw) => list.push({ x, z, w, d, yaw, extra: true })
  lindeBenches(
    {
      box() {},
      cyl() {},
      shape() {},
      bench() {},
      contacts: { box, circle: (x, z, r) => box(x, z, 2 * r, 2 * r, 0) },
    },
    () => 0,
  )
  return list
}

export function seatTargets(seats) {
  const { add, targets } = samples()
  for (const { x, z, yaw, w, d, extra } of seats) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      n = Math.ceil(w / 0.25)
    const across = Array.from({ length: n + 1 }, (_, i) => (i * w) / n - w / 2)
    const offsets = [-d / 2 - 0.16, -d / 2, 0, d / 2, d / 2 + 0.16]
    if (extra) {
      offsets.push(-0.28, 0.28)
      if (n % 2) across.push(0)
    }
    for (const a of [-w / 2 - 0.16, ...across, w / 2 + 0.16])
      for (const b of offsets) {
        const px = x + a * c + b * s
        const pz = z - a * s + b * c
        for (const heading of [0, 0.64, 1.57, 2.04]) add(px, pz, heading, 1)
        for (let k = -15; k <= 16; k++) {
          const theta = (k * Math.PI) / 16
          add(px + 1.6 * Math.sin(theta), pz - 1.6 * Math.cos(theta), theta, 0)
        }
      }
  }
  return targets.values()
}

const group = () => ({
  tested: 0,
  arrived: 0,
  blocked: 0,
  missing: 0,
  altitude: 0,
  separation: 0,
  examples: [],
})

function harness({ obstruction, buildingAt, wet, ground }) {
  const key = crypto.randomUUID()
  const blocked = (x, z, y) => !!obstruction(buildingAt, wet, ground, x, z, y)
  // A target walking in the middle of a solid can't be reached in play.
  const solid = (x, z) => blocked(x, z) || staticBlock(x, z)
  const pair = (x, z, yaw, mode) => {
    const s = lobby(key, now),
      a = enter(s, key, null, now),
      b = enter(s, key, null, now)
    a.pose = { x: -11, z: 103, y: elevation(-11, 103), room: '', mode: 0, yaw: 0, pitch: 0 }
    b.pose = { ...a.pose, x, z, mode, yaw, y: mode ? 90 : elevation(x, z) }
    return { s, a, b }
  }
  const teleport = (row, { s, a, b }, at = now) => {
    row.tested++
    const { x, z, yaw, mode } = b.pose
    const landing = handle(s, a, { type: 'teleport', id: b.id, seq: 1 }, at)
    const p = a.pose
    let issue
    if (landing.event?.type !== 'move') issue = 'missing'
    else {
      row.arrived++
      const distance = Math.hypot(x - p.x, z - p.z)
      if (!mode && (distance < 0.58 || distance > 3.51)) issue = 'separation'
      else if (blocked(p.x, p.z)) issue = 'blocked'
      else if (Math.abs(ground(p.x, p.z) - p.y) > 0.5) issue = 'altitude'
    }
    if (issue) {
      row[issue]++
      if (row.examples.length < 15)
        row.examples.push({ issue, x, z, yaw, to: issue === 'missing' ? null : [p.x, p.z, p.y] })
    }
  }
  const run = (report, targets) => {
    for (const [x, z, yaw, mode] of targets) {
      if (!mode && solid(x, z)) continue
      teleport(mode ? report.flying : report.walking, pair(x, z, yaw, mode))
    }
  }
  return { blocked, solid, pair, teleport, run }
}

export function checkArrivals(qa, flights) {
  const report = { flights: flights.length, walking: group(), flying: group() }
  harness(qa).run(report, railTargets(flights))
  return report
}

// Find a clear spot where the sit control would pick this very seat.
function approach(ground, seat, { blocked, solid }) {
  for (const d of [1.03, 0.75, 1.38, 0.6, 1.6])
    for (let k = 0; k < 24; k++) {
      const a = seat.yaw + (k * Math.PI) / 12
      const x = cm(seat.x + d * Math.sin(a)),
        z = cm(seat.z + d * Math.cos(a))
      if (solid(x, z)) continue
      const found =
        patioChair(ground, { x, z }, reach) ??
        benchInReach(ground.benches, { x, z }, ground(x, z), reach, blocked)
      if (found === seat) return [x, z]
    }
  throw new Error(`No approach reaches the seat at ${seat.x}, ${seat.z}`)
}

function sit({ s, b }, { x, y, z, yaw }) {
  handle(s, b, { type: 'object', action: 'sit', serial: 1, x, z }, now + 100)
  const pose = { ...b.pose, x, z, y, yaw: Math.PI - yaw, sitting: true }
  handle(s, b, { type: 'move', pose }, now + 200)
  if (!b.pose.sitting || !s.world.objects.seats[b.id])
    throw new Error(`The room refused the seat at ${x}, ${z}`)
}

export function checkSeats(qa) {
  const { ground } = qa
  const seats = [...ground.benches, ...ground.chairs]
  const report = { seats: seats.length, walking: group(), flying: group(), seated: group() }
  const test = harness(qa)
  test.run(report, seatTargets([...seats, ...gardenSurround()]))
  for (const seat of seats) {
    const visit = test.pair(...approach(ground, seat, test), 0, 0)
    sit(visit, seat)
    test.teleport(report.seated, visit, now + 400)
  }
  return report
}
