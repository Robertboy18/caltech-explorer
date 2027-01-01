import { hydrant } from '../grounds/westHydrant'
import { hedge } from '../grounds/walkDetails'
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

function border(b, ground, west, east, z = tall.z) {
  hedge(b, ground, west, z, east - west, 0, tall.h)
  const heights = Array.from({ length: 17 }, (_, i) => ground(west + (i * (east - west)) / 16, z))
  b.contacts?.box(
    (west + east) / 2, z, east - west + 2 * half, 2 * half, 0,
    Math.min(...heights) - 0.1, Math.max(...heights) + tall.h,
  )
}

// The hedge returns east of the opening, behind the bench. Leave the
// full span of the arch accessible from the mall.
export function merkinSeat(b, ground) {
  // Keep a continuous narrow garden path between the hedge and the
  // bench and planter, including room for somebody arriving on foot.
  border(b, ground, -128.48, -119.62, 79.13)
  merkinBench(b, ground, -127.94, 81.06)
}

// The hedge turns south before the final arch. The small yellow hydrant
// occupies a break opposite the east approach, clear of the stone walk.
export function merkinReturn(b, ground) {
  border(b, ground, -119.19, -113.38)
  border(b, ground, -111.76, -105.02)
  hydrant(b, ground, -112.57, 79.94)
  for (const x of [-106.82, -105.76, -104.7]) {
    const z = 80.06, length = 5.87
    hedge(b, ground, x, z, 0, length, 1.04)
    const grade = Array.from({length: 9}, (_,i) => ground(x, z+i*length/8))
    b.contacts?.box(x, z+length/2, 1.07, length+.88, 0,
      Math.min(...grade)-.1, Math.max(...grade)+1.09)
  }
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
