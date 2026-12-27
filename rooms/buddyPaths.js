import { campus, offsets, tile } from '../src/wayfinding/grid.js'

const step = offsets(campus)

// A waypoint can clear the exact geometry while the room's arrival cell
// includes the edge of a post. Check the same intervening cells as the
// movement sweep. Each metre square is exactly eight one-byte rows.
// The lower nibble stores undirected E, SE, S and SW walking links.
export function trimPatch(links, left, north, walk) {
  for (let z = 0; z < 8; z++) {
    for (let x = 0; x < 8; x++) {
      const k = tile(left + x, north + z)
      if (k < 0) continue
      const start = z * 64 + x
      if (walk[start] & 1) {
        // Drop all incident links, including those coming from another tile.
        links[k] &= 0xf0
        for (let j = 0; j < 4; j++) if (k >= step[j]) links[k - step[j]] &= ~(1 << j)
      } else if (walk[start]) links[k] &= ~1
      for (let row = 0; row < 8; row++) {
        const cells = walk[start + row * 8]
        if (!cells) continue
        if (cells & 1) links[k] &= ~4
        if (cells & (1 << row)) links[k] &= ~2
        // SW starts one metre east. Include exact corner samples at
        // column 8-row as well as the crossed cell at column 7-row.
        if (cells & (0x180 >> row)) links[k + 1] &= ~8
      }
    }
  }
}
