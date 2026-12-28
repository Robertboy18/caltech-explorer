// Elevated connection between Steele and Powell-Booth: deck, roof, posts, rails.
const white = '#f6f1e6'
const sides = [-1, 1]
const X = 99,
  Z = -75.2,
  rise = 4.36,
  roof = 3.27

// Contacts for a walk whose lower deck is centred at height d, in the argument
// order of steps.solids.box: [x, z, width, depth, angle, bottom, top].
export function steeleWalkBoxes(d) {
  return [
    ...[d, d + roof].map((h) => [X, Z, 4, 9.4, 0, h - 0.14, h + 0.14]),
    ...sides.flatMap((s) =>
      sides.map((k) => [X + s * 1.84, Z + k * 3.33, 0.14, 0.14, 0, d - 0.005, d + 3.285]),
    ),
    // One solid per side covers the balusters and their handrail.
    ...sides.map((s) => [X + s * 1.91, Z, 0.09, 8.4, 0, d + 0.14, d + 1.161]),
  ]
}

export function steeleWalk(b, g) {
  const deck = g(X, -75) + rise
  for (const h of [deck, deck + roof]) b.box(X, h, Z, 4, 0.28, 9.4, white)
  for (const s of sides) {
    for (let j = 0; j < 42; j++)
      b.box(X + s * 1.91, deck + 0.61, -79.25 + j * 0.2, 0.042, 1.02, 0.045, white)
    b.box(X + s * 1.91, deck + 1.12, Z, 0.09, 0.082, 8.4, white)
    for (const k of sides) b.box(X + s * 1.84, deck + 1.64, Z + k * 3.33, 0.14, 3.29, 0.14, white)
  }
  const solids = b.steps?.solids
  if (solids) for (const box of steeleWalkBoxes(deck)) solids.box(...box)
}
