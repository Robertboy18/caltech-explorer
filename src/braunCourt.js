import { basket } from './rules/hoops'
import { seating } from './seating'

// Metres, with the Quantum Hoops basket at (0, 0). The 2026–27 NCAA
// diagram sets the paint. The hall itself is a two-photo fit constrained
// by the southern roof in the Facilities outline and B23 survey.
const foot = 0.3048
const length = 94 * foot,
  width = 50 * foot,
  baseline = -5.25 * foot
const center = baseline + length / 2,
  sideX = 10.65
const halfWidth = 14.26,
  halfDepth = 17.04
const front = 10.485,
  doorX = 10.608,
  opening = 1.89
const sideDoor = 14.735
const bankWidth = 6.54,
  bankPitch = 7.51
const banks = [center - bankPitch, center, center + bankPitch]
const rack = { x: -halfWidth + 0.637, z: -0.42, width: 0.979, depth: 2.887 }
const rims = [
  { x: 0, z: 0, yaw: 0 },
  { x: 0, z: center * 2, yaw: Math.PI },
]
for (const s of [-1, 1])
  for (const z of [4.12, center * 2 - 4.12]) rims.push({ x: s * sideX, z, yaw: (-s * Math.PI) / 2 })
export const court = {
  length,
  width,
  center,
  baseline,
  sideX,
  rims,
  rimHeight: basket.height,
  halfWidth,
  halfDepth,
  laneWidth: 12 * foot,
  freeThrow: baseline + 19 * foot,
  arc: 6.75,
  corner: 6.6,
  line: foot / 6,
  front,
  doorX,
  sideDoor,
  opening,
  banks,
  bankWidth,
  bankPitch,
  rack,
}

export function gymPlan() {
  const back = halfDepth - 1.9
  const spawn = { x: doorX, z: center + back, yaw: -Math.atan2(doorX, back), pitch: -0.008 }
  const seats = []
  for (const bank of banks)
    for (let i = -5; i <= 5; i++) {
      const z = bank + 0.548 * i
      seats.push({
        x: front + 0.152,
        z,
        y: 1.231,
        yaw: Math.atan2(-front, z - center),
        pitch: 0.034,
      })
    }
  function blocked(x, z) {
    const u = Math.abs(x),
      v = Math.abs(z - center)
    if (u > halfWidth - 0.32 || v > halfDepth - 0.32) return true
    if (v > halfDepth - 0.49 && u < 3.84) return true // padded ends
    if (v < bankPitch + bankWidth / 2 + 0.25 && x > front - 0.23) return true
    if (v < bankPitch + bankWidth / 2 + 0.686 && x < -halfWidth + 1.57) return true
    // Equipment rack against the far end of the home stands.
    return (
      Math.abs(x - rack.x) < rack.width / 2 + 0.23 && Math.abs(z - rack.z) < rack.depth / 2 + 0.23
    )
  }
  function exitGap({ x, z }) {
    const v = Math.abs(z - center)
    const gap = (u, d) => (Math.abs(u) < opening / 2 - 0.16 ? d : Infinity)
    return Math.min(gap(Math.abs(x) - doorX, halfDepth - v), gap(v - sideDoor, halfWidth - x))
  }
  function play({ x, z }) {
    return Math.abs(x) <= width / 2 && z >= baseline && z <= center + 2.94
  }
  return { spawn, blocked, seating: seating(seats), exitGap, play }
}
