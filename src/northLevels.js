// Exterior stairs and galleries pass above their entrances. A query
// selects the local deck before looking at a height or guard rectangle.
export const overhead = Symbol('upper treads')

// Keep the contact surfaces, visible recesses and multiplayer queries
// on one plan. Each run's foot faces its link to the building.
export const northPlan = {
  mid: 73.43, width: 1.48, foot: -323.375, turn: -320.91, end: -319.48, link: -324.72,
}
export const westPlan = {
  left: 35.62, right: 55.98, back: -286, front: -287.625, soffit: 6.99,
  landing: 51.24, north: -289.11, south: -287.73, east: 57.6,
  opening: 52, jamb: 55, top: 4.13,
}
export const engineeringPlan = {
  wall: 199.61, mid: 201.75, width: 1.875, foot: -188.375, turn: -191.375,
  end: -193.375, link: -186.44, run: .25, lowerCount: 4, soffit: .204,
}

export function deckFor(ground,x,z) {
  const e=engineeringPlan, b=northPlan
  if (x>=e.wall && x<=e.mid+e.width && z>=e.end && z<=e.link)
    return ground.engineeringDeck
  if (x>=b.mid-b.width && x<=b.mid+b.width && z>=b.link && z<=b.end)
    return ground.northDeck
  if (x>=westPlan.left && x<=westPlan.east && z>=-290.5 && z<=westPlan.back)
    return ground.westDeck
}

export function belowReturn(x,z) {
  const {mid,width,turn,lowerCount,run}=engineeringPlan
  return x>=mid && x<=mid+width && z>=turn && z<=turn+lowerCount*run
}

// The server receives the browser's landing and tread rectangles.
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
  if (!deck || !(y > deck.base + (deck.minimum ?? 3.9))) return
  for (const plate of deck.upper)
    if (Math.abs(deck.base + plate.y - y) < .22 && covers(plate, x, z)) return plate.tier
}

// Wheel probes can cross the last tread onto the next deck. As in the
// walking surface, stay within one stride of the current layer.
export function supportAbove(deck, x, z, previous, lower) {
  let y = lower
  for (const plate of deck.upper) {
    const top = deck.base + plate.y
    if (Math.abs(top - previous) <= 1.3 && covers(plate, x, z))
      y = Math.max(y, top)
  }
  return y
}

// These are the actual rail and door rectangles recorded with the treads.
// A narrow post may touch a visitor at a corner between clearance probes.
export function hitsGuard(deck, x, z, y, radius, height) {
  // Compare in world coordinates. Subtracting a Float32 base can
  // round the top of a plate down and put the tyre inside its own slab.
  for (const [u, w, halfX, halfZ, bottom, top] of deck.guards) {
    if (y >= deck.base+top || y+height <= deck.base+bottom) continue
    const dx = Math.max(0, Math.abs(x - u) - halfX)
    const dz = Math.max(0, Math.abs(z - w) - halfZ)
    if (dx * dx + dz * dz <= radius * radius) return true
  }
  return false
}

// Reserve body clearance around a shared arrival. The survey of the open
// sidewalk below cannot see the handrails along the upper landings.
export function clearDeck(deck, x, z, tier, radius = .22) {
  const y = deckHeight(deck,x,z,tier)
  if (y === undefined) return
  if (hitsGuard(deck,x,z,y,radius + .01,1.86)) return
  const margin = radius + .1
  for (const d of [-margin, margin]) {
    for (const h of [deckHeight(deck,x+d,z,tier),deckHeight(deck,x,z+d,tier)])
      if (h === undefined || Math.abs(h-y) > .41) return
  }
  return y
}
