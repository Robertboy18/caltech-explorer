// The stair doubles back above its own entrance. The shared room receives
// the very same landing and tread rectangles as the browser in its survey.
// The lower stair remains in the ordinary terrain and route maps.
export function covers(plate, x, z) {
  return Math.abs(x - plate.x) <= plate.w + 1e-9 && Math.abs(z - plate.z) <= plate.d + 1e-9
}

export function deckHeight(deck, x, z, tier) {
  if (!deck || !(tier === 1 || tier === 2)) return
  let y
  for (const plate of deck.upper) {
    if (plate.tier === tier && covers(plate, x, z))
      y = Math.max(y ?? -Infinity, deck.base + plate.y)
  }
  return y
}

// Poses travel to centimetre precision. A rounded point on a riser can
// resolve to the adjacent step, but never to a different deck.
export function deckAt(deck, x, z, y) {
  if (!deck || !(y > deck.base + 3.9)) return
  for (const plate of deck.upper)
    if (Math.abs(deck.base + plate.y - y) < .22 && covers(plate, x, z)) return plate.tier
}


// Reserve body clearance around a shared arrival. The survey of the open
// sidewalk below cannot see the handrails along the upper landings.
export function clearDeck(deck, x, z, tier) {
  const y = deckHeight(deck,x,z,tier)
  if (y === undefined) return
  for (const d of [-.32,.32]) {
    for (const h of [deckHeight(deck,x+d,z,tier),deckHeight(deck,x,z+d,tier)])
      if (h === undefined || Math.abs(h-y) > .41) return
  }
  return y
}
