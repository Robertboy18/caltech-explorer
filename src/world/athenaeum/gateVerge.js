import { gateCheeks } from './gateCheeks'
import { hedge } from '../grounds/screenHedge'
import { discLight } from '../grounds/broadWalk'

// The 2024 walk shows an open apron beneath a broad crown and one palm.
// Fit the existing pair of trees to B23 while preserving their seeded slots.
export function gateTree(x, z, k) {
  if (x <= 293 || x >= 295) return
  if (k === 0 && z > 8 && z < 9) return [280, 6, 0, 8.5]
  if (k === 1 && z > 1 && z < 2) return [299.3, 5, 1, 11.5]
}

export function gateVerge(b, ground) {
  gateCheeks(b, ground)
  hedge(b, ground, 295.445, 0.44, 11.21, 1.08, 0.88)
  hedge(b, ground, 301.05, 3.17, 1.08, 4.38, 0.73)
  hedge(b, ground, 301.05, 7.55, 1.08, 4.38, 0.47)
  hedge(b, ground, 301.05, 11.87, 1.08, 4.26, 0.21)
  hedge(b, ground, 283.275, 0.44, 2.55, 1.08, 0.72)
  hedge(b, ground, 275, 9.72, 1.08, 18.56, 0.8)
  discLight(b, 275.75, ground(275.75, 11.55), 11.55)
}
