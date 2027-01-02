// Square pop-up canopies around the two pools: orange pyramid roofs on four
// legs wrapped in red, from the drone tour (P_-DLp0cdXI) at 57-59 s. The
// positions were fitted on that frame to the pool corners and south wall, to
// about half a metre. Size and heights are estimates.
import { umbrellaOrange } from '../grounds/commons'
import { deckY } from './poolRail'

export const canopy = { width: 3, eave: 2.2, apex: 3.05, inset: 0.08 }

export const canopies = [
  // Along the south wall.
  [-126.7, 446.4],
  [-141.8, 447],
  [-155.3, 446.8],
  [-160.7, 446.8],
  // Against Braun.
  [-169.3, 444.6],
  [-171, 441],
  [-171.1, 437],
  [-171, 433],
  [-170.9, 428.8],
  // Beside the Brown Gym wing, stepped out to clear the chairs on its wall.
  [-117.2, 434.4],
  [-117.1, 430.3],
  [-117.1, 426.8],
  [-117.1, 423.5],
]

const skirt = 0.22,
  valance = '#d8461c',
  wrap = '#b8321f',
  frame = '#b9bec0'
const signs = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
]

export function poolCanopies(b) {
  const { width, eave, apex, inset } = canopy
  const half = width / 2,
    leg = half - inset,
    low = deckY + eave
  for (const [x, z] of canopies) {
    for (const [i, [u, v]] of signs.entries()) {
      const [s, t] = signs[(i + 1) % 4]
      b.vertex(x + u * half, low, z + v * half, umbrellaOrange)
      b.vertex(x + s * half, low, z + t * half, umbrellaOrange)
      b.vertex(x, deckY + apex, z, umbrellaOrange)
      // One side of the hanging skirt, from this corner to the next.
      b.box(
        x + ((u + s) / 2) * half,
        low - skirt / 2,
        z + ((v + t) / 2) * half,
        u === s ? 0.025 : width,
        skirt,
        v === t ? 0.025 : width,
        valance,
      )
      const X = x + u * leg,
        Z = z + v * leg
      b.cyl(X, deckY + eave / 2, Z, 0.025, eave, frame)
      b.box(X, deckY + 1.15, Z, 0.11, 1.5, 0.11, wrap)
      b.contacts?.circle(X, Z, 0.07, deckY, low)
    }
    b.contacts?.box(x, z, width, width, 0, low - skirt, deckY + apex)
  }
}
