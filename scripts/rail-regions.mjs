import { tyreRadius } from '../src/gameplay/motion.js'

// Match the bake's 65 × 65 corner probes. The stair index expands every bin
// past the rail ends, so first discard bins that cannot touch either a bike
// or a person. Use the same end offsets, rotations and centre rails as play.
export function* railRegions(blocked) {
  for (const key of blocked.tiles()) {
    const column = Math.round(key / 1024)
    const x = column * 8,
      z = (key - column * 1024) * 8
    if (containsRail(x, z, blocked)) yield [x, z, x + 8, z + 8]
  }
}

function containsRail(x, z, blocked) {
  for (let j = 0; j <= 64; j++)
    for (let i = 0; i <= 64; i++) if (blocked(x + i / 8, z + j / 8, tyreRadius)) return true
  return false
}

// A teammate's default arrival ring is 1.6 m. Cover that ring as well
// as the rotated woodwork, so a second bench, hedge, or tree beside it
// cannot disappear from the room's close-range map.
export function* seatRegions(ground) {
  for (const { x, z, w, d, yaw } of [...ground.benches, ...ground.chairs]) {
    const c = Math.abs(Math.cos(yaw)),
      s = Math.abs(Math.sin(yaw))
    const dx = (w * c + d * s) / 2 + 1.6 + tyreRadius
    const dz = (w * s + d * c) / 2 + 1.6 + tyreRadius
    yield [x - dx, z - dz, x + dx, z + dz]
  }
}
