import { hedge } from './walkDetails'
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
