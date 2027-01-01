// The Braun Athletic Center's frontage on Wilson, EKd2U2vM5dw at 3015-3033 s:
// drifts of river cobbles below the wall, grassy clumps and low cover toward
// the pavement, and bare soil between them. Facilities planting polygons 694
// and 695, either side of the walk to the orange doors. Placement is estimated.
import { inside } from '../../engine/polygons'
import { jitter } from './bedPieces'

export const braunBeds = [
  [[-227.69, 391.44], [-235.15, 391.41], [-235.14, 394.18], [-237.21, 394.21],
    [-237.19, 405.96], [-227.69, 406.05]],
  [[-227.69, 408.55], [-236.89, 408.59], [-237.04, 444.41], [-236.97, 445.11],
    [-236.57, 445.58], [-235.48, 445.97], [-230.89, 446], [-230.92, 422.37], [-227.67, 422.36]],
]
export const braunBed = (x, z) => braunBeds.some(ring => inside(ring, x, z))
const clear = (x, z, r) =>
  [[-r, 0], [r, 0], [0, -r], [0, r]].every(([u, v]) => braunBed(x + u, z + v))

// The middle of each dry stream and how far along Wilson it runs.
const streams = [[-229.7, 392.6, 405], [-229.7, 409.8, 421.4], [-232.5, 423, 445]]
const drifts = [[-235.2, 393.2], [-234.6, 398.6], [-235.4, 403.4], [-234.8, 411.5],
  [-235.5, 418], [-235, 424.5], [-235.6, 431], [-234.9, 437.5], [-235.4, 443]]

export function braunFrontage(ground) {
  const cobbles = [], tufts = [], mats = []
  function add(list, x, z, r, wide, tall, turn, lift = 0) {
    if (clear(x, z, r)) list.push([x, ground(x, z) + lift, z, wide, tall, turn])
  }
  streams.forEach(([middle, from, to], s) => {
    for (let z = from, i = 0; z < to; z += .8, i++)
      for (const side of [-1, 0, 1]) {
        // Ragged edges, with gaps where the soil shows through.
        if (side && jitter(i + 31 * s, side) < .3) continue
        const x = middle + .55 * Math.sin(.6 * z + s) + side * (.72 + .18 * jitter(i, side + 2))
        add(cobbles, x, z + .24 * jitter(side, i), .4,
          .85 + .35 * jitter(i, 7 + side), .8 + .5 * jitter(i, 9), 6.28 * jitter(i + side, 11), .005)
      }
  })
  drifts.forEach(([u, v], d) => {
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + d, r = .34 * Math.sqrt(i)
      add(tufts, u + r * Math.sin(a) * .9, v + r * Math.cos(a) * 1.6, .22,
        .75 + .5 * jitter(i, d), .6 + .5 * jitter(d, i), 6.28 * jitter(i + d, 4))
    }
    for (let i = 0; i < 6; i++)
      add(mats, u + 1.3 + .45 * jitter(d, i), v + 1.2 + .42 * i + .3 * jitter(i, d), .3,
        .32 + .14 * jitter(i, d), .11 + .08 * jitter(d, i), 6.28 * jitter(i, d))
  })
  return { cobbles, tufts, mats }
}
