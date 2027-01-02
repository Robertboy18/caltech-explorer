import { basket } from '../../rules/hoops'
import { seating } from '../../gameplay/seating'
import {
  foot, length, baseline, center, front, bankWidth, bankPitch, aisles, aisleHalf,
  inAisle, treads, treadPitch, firstTread, treadRise, seatEye, floor, rowAt,
} from './braunSteps'

const width = 50 * foot, sideX = 10.65
const halfWidth = 14.26, halfDepth = 17.04
const doorX = 10.608, opening = 1.89, sideDoor = 14.735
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
        y: seatEye,
        yaw: Math.atan2(-front, z - center),
        pitch: 0.034,
      })
    }
  // Above the first row, only the places beside a stair can be reached.
  // Append them so the original seats keep their order.
  for (const aisle of aisles)
    for (let row = 1; row < treads; row++) {
      const step = front + treadPitch * row
      for (const s of [-1, 1]) {
        const x = step + 0.152,
          z = aisle + s * (aisleHalf + 0.274)
        seats.push({
          x,
          z,
          y: seatEye + treadRise * row,
          yaw: Math.atan2(-x, z - center),
          pitch: 0.034,
          approach: [step, aisle - aisleHalf, step + treadPitch, aisle + aisleHalf],
        })
      }
    }
  // Blend between tread centres for the camera. Feet and shared poses
  // use the exact step height, including when standing up from a seat.
  function eyeHeight(x, z) {
    if (!inAisle(z)) return 1.76
    const t = (x - front) / treadPitch - .5, row = Math.floor(t)
    const level = i => i < 0 ? 0 : firstTread + treadRise * Math.min(i, treads - 1)
    return 1.76 + level(row) + (level(row + 1) - level(row)) * (t - row)
  }
  function blocked(x, z) {
    const u = Math.abs(x),
      v = Math.abs(z - center)
    if (u > halfWidth - 0.32 || v > halfDepth - 0.32) return true
    if (v > halfDepth - 0.49 && u < 3.84) return true // padded ends
    if (v < bankPitch + bankWidth / 2 + 0.25 && x > front - 0.23 && !inAisle(z, 0.25)) return true
    if (v < bankPitch + bankWidth / 2 + 0.686 && x < -halfWidth + 1.57) return true
    // Equipment rack against the far end of the home stands.
    return (
      Math.abs(x - rack.x) < rack.width / 2 + 0.23 && Math.abs(z - rack.z) < rack.depth / 2 + 0.23
    )
  }
  // A spectator's name can be visible over the benches even when the
  // footprint below the sight line is out of bounds for walking.
  function blocksLabel(x, z, y) {
    if (!blocked(x,z)) return false
    if (x <= front-.23 || x > halfWidth-.32 || Math.abs(z-center)>bankPitch+bankWidth/2+.25)
      return true
    return y <= .47 + treadRise * rowAt(x)
  }
  function exitGap({ x, z }) {
    const v = Math.abs(z - center)
    const gap = (u, d) => (Math.abs(u) < opening / 2 - 0.16 ? d : Infinity)
    return Math.min(gap(Math.abs(x) - doorX, halfDepth - v), gap(v - sideDoor, halfWidth - x))
  }
  function play({ x, z }) {
    return Math.abs(x) <= width / 2 && z >= baseline && z <= center + 2.94
  }
  return { spawn, blocked, blocksLabel, floor, eyeHeight, seating: seating(seats), exitGap, play }
}
