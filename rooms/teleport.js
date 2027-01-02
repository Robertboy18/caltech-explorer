import { clearDeck, deckAt, deckHeight, deckFor } from '../src/gameplay/northLevels.js'
import { ground, staticBlock, nearDetail, westBlock, indoorBlock, indoorArrival, arrivalBlock } from './playfield.js'
import { indoorHeight } from './indoorHeight.js'
import { front } from '../src/world/braun/braunSteps.js'
import { cannonOnSpine } from './objects.js'
import { acceptLanding, freeInterior, sameArrivalArea } from './motion.js'
import { packPose } from '../src/together/protocol.js'

// A map pin is only an identity. Resolve it against the room's latest pose,
// including a passenger whose location follows the driver's seat.
export function teammateLanding(s, p, target, now) {
  if (!target?.pose || target.away || target.until || p === target || !p.pose) return
  if (
    s.world.motion.falls[p.id] ||
    s.world.objects.seats[p.id] ||
    p.pose.sitting ||
    s.carts.some((c) => c.driver === p.id || c.passenger === p.id)
  )
    return
  const { room, x, y, z, mode, yaw } = target.pose
  // A flyer may be above a whole building. Search the surrounding public
  // ground instead of synthesizing a position on its roof.
  const radii = mode === 1 ? [0, 1, 2, 3, 5, 8, 12, 16, 22, 30, 40, 52] : [1.6, 1, 2.5, 3.5]
  // On the bleachers, try the aisle axis even when facing sideways. If a
  // step is occupied, leave room for a visitor on the flat court below.
  const bleachers = room === '003' && x >= front
  if (bleachers) radii.push(4.25, 5)
  // Prefer the landing under a standing teammate over an adjacent
  // tread. Retain the wider search on slopes without a level spot.
  // The same pavement can be three storeys below a teammate. Resolve
  // the height from the baked rectangles, never from arbitrary client y.
  const stairs=deckFor(ground,x,z)
  const tier = room || mode === 1 ? undefined : deckAt(stairs,x,z,y)
  // On a single narrow flight the next clear tread can be less than
  // a metre away. Still leave more than the shared .58 m body clearance.
  if (tier || (!room && mode !== 1 && stairs?.lower)) radii.push(.7)
  // After trying the normal spacing, a visitor can stand on the next
  // clear tread. Keep the packed separation above the .58 m body limit.
  else if (!room && mode !== 1 && nearDetail(x,z,.6)) radii.push(.6,3)
  // On a stair search one neighbouring tread before jumping three.
  const tolerances = room || mode === 1 ? [Infinity] : tier ? [.15,.22,.36,.55] : [.15,.55]
  const elevation = room || mode === 1 ? 0 : tier ? deckHeight(stairs,x,z,tier) : ground(x,z)
  const blocked = room ? (x,z) => indoorBlock(room,x,z) :
    tier && stairs === ground.westDeck ? (x,z) => westBlock(x,z,elevation,0) ?? true : staticBlock
  const clearance = (at) => !blocked(at.x - 0.28, at.z) && !blocked(at.x + 0.28, at.z) &&
    !blocked(at.x, at.z - 0.28) && !blocked(at.x, at.z + 0.28)
  for (const tolerance of tolerances) for (const r of radii) {
    // Turning must not hide the only lane beside a rail or through a
    // gap in a hedge. On the final ground search try fixed angles at
    // most one 12.5 cm cell apart, always including the four axes.
    const fine = mode !== 1 && !room && !tier && tolerance === .55 &&
      (r === 3 || r === .6 || (r <= 1.6 && radii.includes(.6)))
    if ((r === .6 || r === 3) && mode !== 1 && !fine) continue
    const count = fine ? 4 * Math.ceil(4 * Math.PI * r) : r ? (r > 5 ? 32 : tier || room || r < 1 ? 24 : 12) : 1
    // A narrow north landing can have just one free lane directly
    // across the stair. Keep those two candidates when the target turns.
    for (let i = 0; i < count + (tier || bleachers ? 2 : 0); i++) {
      const theta = i < count ? (fine ? 0 : yaw) + (Math.PI * 2 * i) / count : i === count ? Math.PI / 2 : -Math.PI / 2
      const at = packPose({
        room,
        mode: 0,
        x: x - r * Math.sin(theta),
        z: z + r * Math.cos(theta),
        y: 0,
        yaw: theta,
        pitch: -0.12,
      })
      if (!at || !sameArrivalArea(target.pose, at.z) || blocked(at.x, at.z) || cannonOnSpine(at) != null) continue
      // The server mask is quantized. Leave a little extra clearance so
      // the detailed browser geometry doesn't place a visitor inside a wall.
      if (
        // Cardinal probes alone can straddle the corner of a narrow post.
        // Upper decks have their own exact guards, separate from street level.
        (room ? !indoorArrival(room, at.x, at.z) : !tier && arrivalBlock(at.x,at.z)) ||
        !clearance(at)
      )
        continue
      // A chair's hip height can be several risers above the aisle.
      if (room) at.y = indoorHeight(room, at.x, at.z)
      else {
        at.y = tier ? clearDeck(stairs, at.x, at.z, tier) : ground(at.x,at.z)
        if (at.y === undefined || Math.abs(at.y - elevation) > tolerance) continue
      }
      if (mode !== 1 && !target.pose.sitting && !clearApproach(blocked, target.pose, at)) continue
      if (acceptLanding(s, p, at, now)) return at
    }
  }
  if (room && target.pose.sitting) {
    // Baxter’s outer rows have no wide landing until the end of the aisle.
    // Find the nearest remaining space when the whole group follows.
    const pose = packPose({ room, x, z, y: 0, mode: 0, yaw, pitch: -0.12 })
    const at = pose && freeInterior(s, p, pose, 7, clearance)
    if (!at) return
    at.yaw = Math.atan2(x - at.x, at.z - z)
    if (acceptLanding(s, p, at, now)) return at
  }
}

function clearApproach(blocked, from, to) {
  const n = Math.ceil(Math.hypot(from.x - to.x, from.z - to.z) / 0.15)
  for (let i = 1; i < n; i++) {
    if (blocked(from.x + ((to.x - from.x) * i) / n, from.z + ((to.z - from.z) * i) / n))
      return false
  }
  return true
}
