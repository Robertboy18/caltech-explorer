// B58–59 looking north along the west side of Powell-Booth. The high
// returns place a single tall crown over the bank, set back from the fork.
// Use the existing narrow conifer form. Species and width are estimates.
export const powellTree = { x: 86.26, z: -43.31, height: 27.1, spread: 0.775 }

// Omit the old scattered specimen without changing the random sequence.
export function displacedTree(x, z) {
  return Math.abs(x - 83.993) < 0.05 && Math.abs(z + 39.211) < 0.05
}

// Retain the hedge by the wall and the marker at the turn.
export function powellBank(x, z) {
  return x > 76.65 && x < 89 && z > -56 && z < -37 && x >= 76.92 + Math.max(0, -z - 41.67) * 0.324
}
