// Local only. Exercise the real room handler against the complete rendered
// campus, including the path alignment pass, planted trees and furnishings.
import { enter, handle, lobby } from '../rooms/state.js'
import { staticBlock, ground as elevation } from '../rooms/playfield.js'

const cm = (x) => Math.round(x * 100) / 100

export function railTargets(flights) {
  const targets = new Map()
  const add = (x, z, yaw, mode) => {
    const t = [cm(x), cm(z), cm(yaw), mode]
    targets.set(t.join('/'), t)
  }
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

export function checkArrivals({ obstruction, buildingAt, wet, ground }, flights) {
  const group = () => ({
    tested: 0,
    arrived: 0,
    blocked: 0,
    missing: 0,
    altitude: 0,
    separation: 0,
    examples: [],
  })
  const report = { flights: flights.length, walking: group(), flying: group() }
  const blocked = (x, z) => !!obstruction(buildingAt, wet, ground, x, z)
  const now = 120000,
    key = crypto.randomUUID()
  for (const [x, z, yaw, mode] of railTargets(flights)) {
    // A target walking in the middle of a solid can't be reached in play.
    if (!mode && (blocked(x, z) || staticBlock(x, z))) continue
    const row = mode ? report.flying : report.walking
    row.tested++
    const s = lobby(key, now),
      a = enter(s, key, null, now),
      b = enter(s, key, null, now)
    a.pose = { x: -11, z: 103, y: elevation(-11, 103), room: '', mode: 0, yaw: 0, pitch: 0 }
    b.pose = { ...a.pose, x, z, mode, yaw, y: mode ? 90 : elevation(x, z) }
    const landing = handle(s, a, { type: 'teleport', id: b.id, seq: 1 }, now)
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
  return report
}
