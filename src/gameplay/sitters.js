import { figures, wardrobe } from './people'
import { air } from '../engine/weather'
import { crowdAt } from './stroll'
import { averyTables, terraceSeats, terraceTables } from '../world/hameetman/terrace'
import { courtTables } from '../world/hameetman/courtGuard'
import { broadTables } from '../world/broad/broadCafe'
import { metalSeats } from '../world/grounds/metalTable'

// People at rest on the campus tables and benches. They are scenery: they
// add nothing solid, so a chair or a bench stops a visitor as it did before.

// Of every seat, the most that is taken when campus is busiest. Lunch fills
// the terraces, the footage shows. The shares are otherwise estimates.
const fullest = 0.45
const meal = { 11: 0.7, 12: 1, 13: 1, 14: 0.6, 18: 0.7, 19: 0.7 }
export const seatedShare = (hour) => fullest * crowdAt(hour) * (meal[hour] ?? 0.4)

// Heights in metres above the ground at the chair, as the chairs are built.
const chairHeight = 0.47,
  teakTable = 0.79,
  metalTableTop = 0.76
const cell = 24
const frac = (v) => v - Math.floor(v)
const golden = 0.6180339887

// Each seat keeps a fixed rank, so a busier hour only ever adds people.
// Most of it belongs to the table, which fills some and leaves others free.
const tableRank = (table, seat) => 0.65 * frac(table * golden + 0.07) + 0.35 * frac(seat * 0.381966 + table * 0.29)

function tableSeats() {
  const at = (seat, table, j, top) => ({
    x: seat.x,
    z: seat.z,
    yaw: seat.angle + Math.PI,
    height: chairHeight,
    tableHeight: top,
    tableReach: 0.4,
    rank: tableRank(table, j),
  })
  const teak = [terraceTables, courtTables, averyTables].flatMap((layout) => terraceSeats(layout))
  // Number the tables across every terrace, so no two follow the same pattern.
  const out = teak.map((seat, i) => at(seat, Math.floor(i / 4), i % 4, teakTable))
  const first = teak.length / 4
  broadTables.forEach(([x, z], t) =>
    metalSeats(x, z, true).forEach((seat, j) => out.push(at(seat, first + t, j, metalTableTop))),
  )
  return out
}

// A long bench is shared from one end. The middle stays free, where a
// visitor sits, and a narrow seat is left to them altogether.
function benchSeats(benches, ground) {
  return benches.flatMap((seat) => {
    const { x, z, y, w, d, yaw } = seat
    const height = y - ground(x, z)
    if (w < 1.7 || height < 0.36 || height > 0.64) return []
    const rank = frac(x * golden + z * 0.381966)
    const end = frac(x * 0.7548 + z * 0.5698) < 0.5 ? -1 : 1
    // On a deep seat, sit forward so the shins clear its front face.
    const forward = Math.max(0, d / 2 - 0.17)
    const sit = (along, extra) => {
      const u = x + end * along * Math.cos(yaw) + forward * Math.sin(yaw),
        v = z - end * along * Math.sin(yaw) + forward * Math.cos(yaw)
      return { x: u, z: v, yaw, height: y - ground(u, v), lap: true, rank: rank + extra }
    }
    const outer = w / 2 - 0.36
    // Two only where both still leave the middle clear.
    return outer - 0.62 >= 0.55 ? [sit(outer, 0), sit(outer - 0.62, 0.06)] : [sit(outer, 0)]
  })
}

function sitter(seat, i) {
  const pick = (list, k) => list[Math.floor(frac(i * k + 0.31) * list.length)]
  return {
    ...seat,
    person: {
      id: i + 5,
      size: 0.93 + 0.1 * frac(i * golden),
      seatHeight: seat.height,
      tableHeight: seat.tableHeight,
      tableReach: seat.tableReach,
      lap: seat.lap,
      long: frac(i * 0.754877) < 0.36,
      skin: pick(wardrobe.skin, golden),
      hair: pick(wardrobe.hair, 0.754877),
      shirt: pick(wardrobe.shirt, 0.569840),
      pants: pick(wardrobe.pants, 0.438579),
    },
  }
}

// One pair of batches, near and far, for the seats in each square of campus,
// so a terrace out of sight or out of range costs nothing to draw.
function gather(scene, ground, seats) {
  const squares = new Map()
  for (const seat of seats) {
    const key = Math.floor(seat.x / cell) + ',' + Math.floor(seat.z / cell)
    if (!squares.has(key)) squares.set(key, [])
    squares.get(key).push(seat)
  }
  return Array.from(squares.values(), (members) => {
    const x = members.reduce((sum, s) => sum + s.x, 0) / members.length,
      z = members.reduce((sum, s) => sum + s.z, 0) / members.length
    const batch = (distant) => {
      const start = scene.children.length
      const view = figures(scene, members.length, distant)
      const meshes = scene.children.slice(start)
      // A new batch counts every slot as used, until it is emptied.
      view.begin()
      for (const mesh of meshes) mesh.visible = false
      return { view, meshes }
    }
    return {
      x,
      z,
      radius: Math.max(...members.map((s) => Math.hypot(s.x - x, s.z - z))),
      members: members.map((s) => ({ ...s, y: ground(s.x, s.z) })),
      near: batch(false),
      far: batch(true),
      share: undefined,
      taken: [],
      stale: false,
      distant: false,
    }
  })
}

// Seated figures never move, so their instances are written once, and only
// for a square that has come into range.
function fill(square) {
  for (const [batch, close] of [[square.near, true], [square.far, false]]) {
    batch.view.begin()
    for (const s of square.taken) batch.view.draw(s.person, s.x, s.y, s.z, s.yaw, 0, close)
    batch.view.finish(true)
  }
  square.stale = false
}

export function outdoorSitters(scene, ground, benches = ground.benches ?? []) {
  const seats = [...tableSeats(), ...benchSeats(benches, ground)].map(sitter)
  const squares = gather(scene, ground, seats)

  function update(eye, low, hour, { retimed = false } = {}) {
    // Nobody takes a seat out in the rain.
    const share = air.rainfall.value > 0 ? 0 : seatedShare(hour)
    const most = scene.userData.graphics === 'maximum'
    for (const square of squares) {
      const away = Math.hypot(eye.x - square.x, eye.z - square.z) - square.radius
      // As with walkers, nobody comes or goes in front of a visitor.
      if (share !== square.share && (square.share === undefined || retimed || away > 100)) {
        square.share = share
        square.taken = square.members.filter((s) => s.rank < share)
        square.stale = true
      }
      // A little slack either way keeps the detail from flickering.
      square.distant = !most && away > (square.distant ? 12 : 16)
      const inRange = away <= (low ? 48 : 98)
      if (inRange && square.stale) fill(square)
      for (const [batch, used] of [[square.near, !square.distant], [square.far, square.distant]])
        for (const mesh of batch.meshes) mesh.visible = inRange && used && mesh.count > 0
    }
  }

  return {
    update,
    seated: () => squares.flatMap((q) => q.taken).map(({ x, z, yaw }) => ({ x, z, yaw })),
  }
}
