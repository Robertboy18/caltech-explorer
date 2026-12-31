import { driveRoute } from '../gameplay/navigation/drive.js'

// The two outer segments of the North Field walk make good stopping
// points before the bollards on Wilson's side or the tree by the pools.
// A turn to the door would sweep the tail through the bike racks.
const braunStops = [{ position: [-194.4, 390.15] }, { position: [-165.6, 412.12] }]
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

export async function driveToEntrance(graph, from, place, goals, fits, pause) {
  if (place.code !== '003' || place.atWheel || !goals[0]?.entry)
    return driveRoute(graph, from, goals, fits, pause)

  const door = goals[0]
  // An existing cart inside the forecourt may be able to reach the doors
  // directly. Avoid sending it back out through the posts.
  if (gap(from, door.position) < 15) {
    const direct = await driveRoute(graph, from, goals, fits, pause)
    if (direct) return direct
  }
  const plan = await driveRoute(graph, from, braunStops, fits, pause)
  if (!plan) return null
  // Keep the original landmark and the real door. As on other drives this
  // is the walking distance estimate. Parking starts a fresh on-foot route.
  return { ...plan, goal: door, walk: gap(plan.line.at(-1), door.position) }
}
