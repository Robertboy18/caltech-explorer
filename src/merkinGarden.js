import { hedge } from './walkDetails'
import { merkinStation } from './merkinStation'
import { merkinBench } from './merkinBench'

// Planting west of the Merkin door: a tall clipped hedge with a low one in
// front. Extent and both heights are estimates. The walk east of x=-132
// stays open.
const west = -149, east = -133.4
const tall = { z: 79.68, h: 1.2 }, low = { z: 80.54, h: 0.52 }
const half = 0.45

export function merkinGarden(b, ground) {
  hedge(b, ground, west, low.z, east - west, 0, low.h)
  border(b, ground, west, east)
}

function border(b, ground, west, east) {
  hedge(b, ground, west, tall.z, east - west, 0, tall.h)
  const heights = Array.from({ length: 17 }, (_, i) => ground(west + (i * (east - west)) / 16, tall.z))
  b.contacts?.box(
    (west + east) / 2, tall.z, east - west + 2 * half, 2 * half, 0,
    Math.min(...heights) - 0.1, Math.max(...heights) + tall.h,
  )
}

// The hedge returns east of the opening, behind the bench. Leave the
// full span of the arch accessible from the mall.
export function merkinSeat(b, ground) {
  border(b, ground, -128.48, -119.62)
  merkinBench(b, ground, -127.94, 81.06)
}

// West pair, seen from the walk at 22:38. The south-facing slatted seats
// have curled dark ends. Append them after the existing east bench.
const westPair = [-147.31, -144.97]
const benchZ = 82.88

export function merkinShade(shade) {
  for(const x of westPair) {
    shade(x, benchZ, 1.19, '#37251952','#35251931')
    for (const side of [-1,1]) shade(x+side*.72, benchZ-.03,.41,'#311f16aa','#341f1744')
  }
}

export function merkinWest(b, ground) {
  merkinStation(b)
  const z = benchZ, iron = '#352f2e'
  for (const x of westPair) {
    merkinBench(b, ground, x, z)
    const seat = ground(x,z) + .46
    for (const side of [-1,1]) {
      const u = x + side * .895
      b.box(u, seat + .213, z - .049, .036, .043, .52, iron)
      b.box(u, seat + .183, z + .229, .036, .042, .106, iron, 0, 0, .76)
      b.box(u, seat + .086, z + .214, .036, .038, .178, iron, 0, 0, -1.19)
      b.box(u, seat + .103, z - .21, .036, .226, .043, iron)
    }
  }
}
