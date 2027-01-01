import { deckAt, deckHeight, supportAbove, deckFor, overhead, northPlan } from '../../gameplay/northLevels'

// Exterior stair on the east end of Bechtel's northwest wing. Facilities
// path 1319 and the May 2017 plans fix the wall and the direction of travel.
// B23 returns put the two turns at 6.41 / 9.91 and the landings at 8.16 /
// 11.66 in campus coordinates. Riser counts and steel sections are estimates.
const steel = '#343537', graphite = '#292b2d', concrete = '#b7b1a5'
// Align the change from sidewalk to return flight with the room's 1/8 m
// cells. Otherwise a single cell can reject the sidewalk below the landing.
const {width,mid,foot,turn,end,link} = northPlan
const east = mid + width
const length = turn - foot, landing = end - turn, count = 10

// Positions use campus x,z and heights above the residence base. Sloped
// pieces rotate about X. A stepIndex takes the maximum height in a cell,
// so give it only one pair of flights. The other deck stays above the
// entrance. A separate index can request the upper pair with level = 1.
export function northStair(draw, support, guard, level = 0) {
  const upper = []
  function plate(x, y, z, w, d, h, tier, tint, inset = 0) {
    draw(x, y - h / 2, z, w, h, d, tint)
    if (tier === level) support?.(x, y - h / 2, z, w, h, d, tint)
    else if (tier > level) {
      guard?.(x, z - inset / 2, w, d - inset, y - h, y, overhead)
      if (support) upper.push({ x, z, y, tier, w: w / 2, d: d / 2 })
    }
  }

  function fence(x, y, z, w, d, n, bottom) {
    for (const offset of [.31, 1.075])
      draw(x, y + offset, z, w || .055, .054, d ? d - .055 : .055, graphite)
    // The short returns share their end posts with the transverse
    // fence and flights. The north ends run into the concrete.
    for (let i = d ? 1 : 0; i <= (d ? n - 1 : n); i++)
      draw(x + w * (i / n - .5), y + .51, z + d * (i / n - .5), .048, 1.16, .048, steel)
    guard?.(x, z, w || .08, d || .08, bottom, y + 1.12)
  }

  function flight(tier, side, start, finish) {
    // The wall run steps up onto the turn. Its last riser is the edge
    // of the platform itself, with no duplicate tread at that height.
    const rise = (finish - start) / (side < 0 ? count + 1 : count)
    const x = mid + side * width / 2, z = (foot + turn) / 2, y = (start + finish) / 2
    const run = length / count
    const pitch = side * Math.atan2(finish - start, length), span = Math.hypot(length, finish - start)
    for (let i = 0; i < count; i++) {
      const v = start + (i + 1) * rise, at = (side < 0 ? foot : turn) - side * (i + .5) * run
      plate(x, v, at, width, run, .077, tier, concrete)
      // The centre barrier spans both rails even where the wall run
      // is much lower. A camera can also brush the rail against the wall.
      guard?.(mid + side * (width - .045), at, .08, run, tier ? v - .22 : -.1, v + 1.12)
      if (side > 0) {
        guard?.(mid, at, .17, run, tier ? v - .22 : -.1, v + 1.12)
      } else if (tier) {
        guard?.(mid - .045, at, .08, run, v - .22, v + 1.12)
      }
    }
    for (const s of [-1, 1]) {
      const rail = x + s * (width / 2 - .045)
      draw(rail, y - .07, z, .087, .19, span, steel, pitch)
      for (const [offset, h] of [[1.075, .06], [.31, .034]])
        draw(rail, y + offset, z, .053, h, span, graphite, pitch)
      for (let i = 0; i <= 4; i++) {
        const t = i / 4, v = side < 0 ? t : 1 - t
        draw(rail, start + (finish - start) * v + .51, foot + length * t, .045, 1.15, .045, steel)
      }
    }
  }

  for (let tier = 0; tier < 2; tier++) {
    // The simulated paving at the first riser sits lower than the
    // surveyed pavement. Distribute the difference down this run.
    const start = tier ? 4.15 : .1, half = 2.4 + tier * 3.5, top = 4.15 + tier * 3.5
    flight(tier, -1, start, half)
    flight(tier, 1, half, top)
    const z = (turn + end) / 2
    plate(mid, half, z, 2 * width, landing, .19, tier, steel)
    for (const at of [turn + .075, end - .075])
      draw(mid - .08, half - .27, at, 2 * width + .1, .16, .14, steel)
    fence(mid, half, end - .04, 2 * width - .09, 0, 3, tier ? half - .2 : -.1)
    fence(east - .045, half, z - .02, 0, landing - .04, 2, tier ? half - .2 : -.1)
    // The approach passes under the north landing. Inset the underside
    // guard by less than the camera radius so the tyre on the penultimate
    // step can reach the final tread without hitting the platform's edge.
    const north = (link + foot) / 2
    plate(mid, top, north, 2 * width, foot - link, .17, tier + 1, steel, .15)
    fence(east - .045, top, north, 0, foot - link, 2, top - .17)
    if (tier) fence(mid - width / 2, top, foot - .04, width - .09, 0, 2, top - .17)
  }

  // ZGF's courtyard view shows a single support at the outer corner
  // and two dark sconces fixed to the blank concrete return.
  draw(east - .12, 1.02, end - .13, .16, 2.26, .16, steel)
  guard?.(east - .12, end - .13, .16, .16, -.11, 2.15)
  for (const y of [4.8, 8.3])
    draw(71.89, y, -320.53, .14, .23, .3, '#493e37')
  // The rail stops at each turn, but the blank end wall continues.
  // Include that face in the upper survey for the outer tyre.
  guard?.(71.78, (link + end) / 2, .1, end - link, 0, 11.01)
  // The closed doors, pulls and thresholds project beyond the link wall.
  guard?.(73.135, -324.89, 2.61, .42, 0, 11.01)
  return upper
}

// Only the visitor moving on this stair has a floor history. Keep the
// public terrain, camera rays, routing and everyone else at the lower level.
// Probing the front wheel or a blocked step must not advance the visitor.
export function residenceFloor(ground, visitor) {
  let lastX, lastZ, lastY, deck
  function support(x,z,previous) {
    const y=ground(x,z)
    if(previous===undefined || previous<deck.base+(deck===ground.northDeck?2.8:1.5))return y
    return supportAbove(deck,x,z,previous,y)
  }
  function floor(x,z){
    const here=deckFor(ground,visitor.x,visitor.z)
    if(!here){
      lastY=undefined
      return ground(x,z)
    }
    if(here!==deck){
      lastY=undefined
      deck=here
    }
    if (lastY === undefined || visitor.x !== lastX || visitor.z !== lastZ) {
      // A map jump starts at the lower surface. Steering samples and
      // actual strides use the last accepted position only.
      if (Math.abs(visitor.x-lastX) > .7 || Math.abs(visitor.z-lastZ) > .7) lastY = undefined
      lastX = visitor.x
      lastZ = visitor.z
      lastY = support(lastX, lastZ, lastY)
    }
    if (x === lastX && z === lastZ) return lastY
    return deckFor(ground,x,z)===deck ? support(x,z,lastY) : ground(x,z)
  }
  Object.assign(floor,ground)
  floor.reset = () => { lastY = undefined }
  // The public terrain already contains the first pair of flights (0).
  // A link only selects a deck under the visitor, never an arbitrary height.
  floor.level = () => {
    const { x, z } = visitor
    if (!deckFor(ground,x,z)) return
    const y = floor(x,z)
    if (deck === ground.westDeck || y > ground(x,z) + .01) return deckAt(deck,x,z,y)
    if (deck === ground.engineeringDeck || (deck === ground.northDeck && z > foot)) return 0
  }
  floor.restore = tier => {
    const { x, z } = visitor
    deck = deckFor(ground,x,z)
    lastX = x
    lastZ = z
    lastY = deckHeight(deck, x, z, tier)
  }
  floor.restoreHeight = y => floor.restore(deckAt(deckFor(ground,visitor.x,visitor.z), visitor.x, visitor.z, y))
  if (ground.northDeck || ground.engineeringDeck || ground.westDeck) floor.contacts = {
    hits(x,z,radius,bottom,top,ignore) {
      // The treads are solid ceilings from below. From above, only
      // the stringers, parapets and rails should obstruct movement.
      const here = deckFor(ground,x,z)
      const above = here && bottom >= here.base + (here.contact ?? (here===ground.engineeringDeck?2:4.14))
      return ground.contacts.hits(x,z,radius,bottom,top,above ? overhead : ignore)
    },
  }
  return floor
}
