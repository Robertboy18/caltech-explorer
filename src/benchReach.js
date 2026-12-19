// A bench can be taken from the front, or from behind and from either end
// where nothing stands between the visitor and the seat. The probe runs
// above the slats, so the bench itself never counts as the obstacle.
const front = 0.2,
  probe = 0.45,
  stride = 0.1

export function benchSide(seat, x, z) {
  return (x - seat.x) * Math.sin(seat.yaw) + (z - seat.z) * Math.cos(seat.yaw)
}

function clearPath(seat, x, z, obstacle) {
  const length = Math.hypot(seat.x - x, seat.z - z),
    n = Math.ceil(length / stride)
  for (let i = 1; i < n; i++) {
    const t = i / n
    if (obstacle(x + (seat.x - x) * t, z + (seat.z - z) * t, seat.y + probe)) return false
  }
  return true
}

// floor is the walking surface under the visitor. obstacle(x, z, y) tests
// a point at an absolute height.
export function benchInReach(benches, { x, z }, floor, reach, obstacle) {
  return benches.find(
    (seat) =>
      Math.hypot(x - seat.x, z - seat.z) < reach &&
      Math.abs(seat.y - floor - 0.5) < 0.4 &&
      (benchSide(seat, x, z) > front || clearPath(seat, x, z, obstacle)),
  )
}
